import { EventEmitter } from 'node:events';
import WebSocket from 'ws';
import { buildProbeScript } from './selectors.js';

/**
 * Pure WebSocket Chrome DevTools Protocol client tailored for Antigravity IDE.
 */
export class CdpClient extends EventEmitter {
  /**
   * @param {{ cdpHost?: string, cdpPort?: number, targetUrlHints?: string[], requestTimeoutMs?: number }} options
   */
  constructor(options = {}) {
    super();
    this.cdpHost = options.cdpHost || '127.0.0.1';
    this.cdpPort = options.cdpPort || 9000;
    this.targetUrlHints = options.targetUrlHints || [
      'extensionView=true',
      'hostVariant=antigravity',
      'workbench',
      'antigravity',
      'index.html',
    ];
    this.requestTimeoutMs = options.requestTimeoutMs || 5000;

    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.contexts = new Map();
    this.activeContextId = null;
    this.targetInfo = null;
    this.preferredWorkspacePath = null;
    this.state = 'disconnected'; // 'disconnected' | 'connecting' | 'connected'
    this.lastError = null;
    this.closed = false;
    this.reconnectTimer = null;
    this.reconnectDelayMs = 1000;
  }

  /**
   * Fetch available debuggable targets from CDP HTTP endpoint.
   * @returns {Promise<Array<object>>}
   */
  async listTargets() {
    const endpoints = [
      `http://${this.cdpHost}:${this.cdpPort}/json/list`,
      `http://${this.cdpHost}:${this.cdpPort}/json`,
    ];

    let lastErr = null;
    for (const url of endpoints) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} from ${url}`);
        }
        const data = await res.json();
        if (Array.isArray(data)) {
          return data;
        }
      } catch (err) {
        lastErr = err;
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastErr || new Error('Failed to fetch CDP target list.');
  }

  /**
   * Compute target priority score (higher prefers the Antigravity chat iframe).
   * @param {object} t
   * @returns {number}
   */
  scoreTarget(t) {
    if (!t) return -Infinity;
    const url = String(t.url || '').toLowerCase();
    const hay = `${url} ${String(t.title || '').toLowerCase()}`;
    let score = t.type === 'page' ? 10 : 1;

    if (t.type === 'iframe') {
      if (url.includes('extensionview=true') || url.includes('hostvariant=antigravity')) {
        score += 300;
      }
      if (/\/c\/[0-9a-f-]+/i.test(url)) {
        score += 100;
      }
      if (url.startsWith('vscode-webview://') && !url.includes('extensionview=true')) {
        score -= 50;
      }
    }

    for (const hint of this.targetUrlHints) {
      if (hay.includes(String(hint).toLowerCase())) {
        score += 40;
      }
    }

    if (this.preferredWorkspacePath) {
      try {
        const normPref = String(this.preferredWorkspacePath).replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase();
        const decodedUrl = decodeURIComponent(url).replace(/\\/g, '/').toLowerCase();
        if (normPref && decodedUrl.includes(normPref)) {
          score += 500;
        }
      } catch {}
    }
    return score;
  }

  setPreferredWorkspace(wsPath) {
    this.preferredWorkspacePath = wsPath ? String(wsPath).trim() : null;
  }

  /**
   * Choose the best target (preferring the Antigravity chat iframe, excluding DevTools itself).
   * @param {Array<object>} targets
   * @returns {object | null}
   */
  selectTarget(targets) {
    const candidates = targets.filter(
      (t) =>
        t &&
        t.webSocketDebuggerUrl &&
        !String(t.url || '').startsWith('devtools://') &&
        (t.type === 'page' || t.type === 'iframe' || t.type === 'webview' || !t.type)
    );

    if (candidates.length === 0) {
      return null;
    }

    const scored = candidates.map((t) => ({ target: t, score: this.scoreTarget(t) }));
    scored.sort((a, b) => b.score - a.score);
    return scored[0].target;
  }

  /**
   * Check whether a higher-priority CDP target (such as the chat iframe) has appeared.
   * @returns {Promise<{ found: boolean, target?: object }>}
   */
  async hasBetterTarget() {
    try {
      const targets = await this.listTargets();
      const best = this.selectTarget(targets);
      if (!best) return { found: false };
      if (!this.targetInfo) return { found: true, target: best };

      const currentStillExists = targets.some((t) => t && t.id === this.targetInfo.id);
      if (!currentStillExists) {
        return { found: true, target: best };
      }

      const currentTarget = targets.find((t) => t && t.id === this.targetInfo.id) || this.targetInfo;
      if (best.id !== this.targetInfo.id && this.scoreTarget(best) > this.scoreTarget(currentTarget)) {
        return { found: true, target: best };
      }
      if (best.id === this.targetInfo.id && best.url !== this.targetInfo.url) {
        this.targetInfo = best;
        return { found: true, target: best };
      }
      return { found: false };
    } catch {
      return { found: false };
    }
  }

  setState(nextState, errorMessage = null) {
    this.state = nextState;
    this.lastError = errorMessage;
    this.emit('status', this.getStatus());
  }

  getStatus() {
    return {
      state: this.state,
      lastError: this.lastError,
      cdpEndpoint: `http://${this.cdpHost}:${this.cdpPort}`,
      targetTitle: this.targetInfo?.title || null,
      targetUrl: this.targetInfo?.url || null,
      activeContextId: this.activeContextId,
    };
  }

  /**
   * Connect to the discovered IDE target via WebSocket.
   */
  async connect() {
    if (this.closed) return;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    this.cleanupSocket();
    this.setState('connecting', null);

    try {
      const targets = await this.listTargets();
      const target = this.selectTarget(targets);
      if (!target) {
        throw new Error('No debuggable Antigravity page target found at CDP port.');
      }
      this.targetInfo = target;

      await this.openWebSocket(target.webSocketDebuggerUrl);
      await this.sendCommand('Runtime.enable');

      // Wait briefly for initial executionContextCreated events
      await new Promise((r) => setTimeout(r, 120));
      await this.findBestContext();

      this.reconnectDelayMs = 1000;
      this.setState('connected', null);
      this.emit('connected', this.getStatus());
    } catch (err) {
      this.cleanupSocket();
      const message = err?.message || String(err);
      this.setState('disconnected', message);
      this.scheduleReconnect();
      throw err;
    }
  }

  openWebSocket(wsUrl) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      let settled = false;

      const onOpen = () => {
        settled = true;
        this.ws = ws;
        ws.on('message', (data) => this.handleMessage(data));
        ws.on('close', () => this.handleSocketClose());
        ws.on('error', (err) => this.handleSocketError(err));
        resolve();
      };

      const onError = (err) => {
        if (!settled) {
          settled = true;
          reject(err);
        }
      };

      ws.once('open', onOpen);
      ws.once('error', onError);
    });
  }

  handleMessage(raw) {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }

    if (typeof msg.id === 'number') {
      const entry = this.pending.get(msg.id);
      if (!entry) return;
      this.pending.delete(msg.id);
      clearTimeout(entry.timer);
      if (msg.error) {
        entry.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      } else {
        entry.resolve(msg.result);
      }
      return;
    }

    if (msg.method === 'Runtime.executionContextCreated' && msg.params?.context) {
      const ctx = msg.params.context;
      this.contexts.set(ctx.id, ctx);
    } else if (msg.method === 'Runtime.executionContextDestroyed' && msg.params?.executionContextId) {
      const id = msg.params.executionContextId;
      this.contexts.delete(id);
      if (this.activeContextId === id) {
        this.activeContextId = null;
      }
    } else if (msg.method === 'Runtime.executionContextsCleared') {
      this.contexts.clear();
      this.activeContextId = null;
    }
  }

  handleSocketError(err) {
    this.lastError = err?.message || 'CDP WebSocket error';
  }

  handleSocketClose() {
    this.cleanupSocket();
    if (!this.closed) {
      this.setState('disconnected', this.lastError || 'CDP connection closed');
      this.scheduleReconnect();
    }
  }

  cleanupSocket() {
    for (const [, entry] of this.pending.entries()) {
      clearTimeout(entry.timer);
      entry.reject(new Error('CDP connection closed'));
    }
    this.pending.clear();
    this.contexts.clear();
    this.activeContextId = null;

    if (this.ws) {
      try {
        this.ws.removeAllListeners();
        if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
          this.ws.terminate();
        }
      } catch {}
      this.ws = null;
    }
  }

  scheduleReconnect() {
    if (this.closed || this.reconnectTimer) return;
    const delay = this.reconnectDelayMs;
    this.reconnectDelayMs = Math.min(this.reconnectDelayMs * 2, 10000);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect().catch(() => {});
    }, delay);
  }

  async reconnect() {
    this.reconnectDelayMs = 1000;
    return this.connect();
  }

  sendCommand(method, params = {}) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error('CDP WebSocket is not connected.'));
    }
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP command timed out: ${method}`));
      }, this.requestTimeoutMs);

      this.pending.set(id, { resolve, reject, timer });
      this.ws.send(JSON.stringify({ id, method, params }), (err) => {
        if (err) {
          clearTimeout(timer);
          this.pending.delete(id);
          reject(err);
        }
      });
    });
  }

  /**
   * Evaluate JavaScript expression in the specified or active execution context.
   */
  async evaluate(expression, { contextId = this.activeContextId, awaitPromise = false, returnByValue = true } = {}) {
    const params = {
      expression,
      awaitPromise,
      returnByValue,
    };
    if (contextId !== null && contextId !== undefined) {
      params.contextId = contextId;
    }

    const result = await this.sendCommand('Runtime.evaluate', params);
    if (result?.exceptionDetails) {
      const desc =
        result.exceptionDetails.exception?.description ||
        result.exceptionDetails.text ||
        'Runtime.evaluate exception';
      throw new Error(desc);
    }
    return returnByValue ? result?.result?.value : result?.result;
  }

  /**
   * Probe all known execution contexts and pick the one containing the chat UI.
   */
  async findBestContext() {
    const probeExpr = buildProbeScript();
    const ids = Array.from(this.contexts.keys());

    if (ids.length === 0) {
      this.activeContextId = null;
      return null;
    }

    let bestId = ids[0];
    let bestScore = -1;

    for (const id of ids) {
      try {
        const probe = await this.evaluate(probeExpr, { contextId: id });
        if (probe && typeof probe.score === 'number' && probe.score > bestScore) {
          bestScore = probe.score;
          bestId = id;
        }
      } catch {
        // Ignore isolated contexts that reject evaluation
      }
    }

    this.activeContextId = bestId;
    return bestId;
  }

  async insertText(text) {
    return this.sendCommand('Input.insertText', { text: String(text) });
  }

  async pressKey(key, code, virtualKeyCode, modifiers = 0) {
    const modParam = modifiers ? { modifiers } : {};
    await this.sendCommand('Input.dispatchKeyEvent', {
      type: 'rawKeyDown',
      key,
      code,
      windowsVirtualKeyCode: virtualKeyCode,
      nativeVirtualKeyCode: virtualKeyCode,
      ...modParam,
    });
    await this.sendCommand('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key,
      code,
      windowsVirtualKeyCode: virtualKeyCode,
      nativeVirtualKeyCode: virtualKeyCode,
      ...modParam,
    });
  }

  async pressEnter() {
    await this.pressKey('Enter', 'Enter', 13);
  }

  async pressEscape() {
    await this.pressKey('Escape', 'Escape', 27);
  }

  async moveMouse(x, y) {
    await this.sendCommand('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: Math.round(x),
      y: Math.round(y),
    });
  }

  close() {
    this.closed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.cleanupSocket();
    this.setState('disconnected', null);
  }
}
