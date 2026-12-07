import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { CdpClient } from './cdp-client.js';
import { sanitizeHtml } from './sanitizer.js';
import {
  buildClickActionScript,
  buildClickEffortOptionScript,
  buildClickModelOptionScript,
  buildClickSubmenuItemScript,
  buildClickViewUsageScript,
  buildClickWorkbenchDialogButtonScript,
  buildFocusDirtyTabScript,
  buildInspectWorkbenchUnsavedScript,
  buildCloseModelMenuScript,
  buildCloseUsageModalScript,
  buildDomEnterFallbackScript,
  buildExtractStateScript,
  buildFallbackInsertTextScript,
  buildFocusModelRowScript,
  buildHoverMenuItemInLevelScript,
  buildInstallObserverScript,
  buildListConversationsScript,
  buildNewConversationScript,
  buildOpenModelMenuScript,
  buildPrepareInputScript,
  buildReadEffortSubmenuScript,
  buildReadInputTextScript,
  buildReadModelMenuScript,
  buildReadSubmenuAtLevelScript,
  buildReadUsageScript,
  buildSelectConversationScript,
  buildSubmitScript,
} from './selectors.js';

const MAX_MESSAGE_LENGTH = 20000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createEmptyState() {
  return {
    hasContainer: false,
    containerSelector: null,
    hasInput: false,
    inputSelector: null,
    currentModel: null,
    currentWorkspace: null,
    usage: null,
    promptQueue: [],
    isGenerating: false,
    actions: [],
    messages: [],
    snapshotHtml: '',
    updatedAt: null,
  };
}

function hashStatePayload(state) {
  const canonical = JSON.stringify({
    hasContainer: state.hasContainer,
    hasInput: state.hasInput,
    currentModel: state.currentModel,
    currentWorkspace: state.currentWorkspace,
    usage: state.usage,
    promptQueue: state.promptQueue,
    isGenerating: state.isGenerating,
    actions: state.actions,
    messages: state.messages,
    snapshotHtml: state.snapshotHtml,
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

/**
 * Coordinates CDP polling, DOM sanitization, message injection, action clicks, and model selection.
 */
export class BridgeService extends EventEmitter {
  /**
   * @param {object} config
   * @param {{ cdpClient?: CdpClient }} [deps]
   */
  constructor(config, deps = {}) {
    super();
    this.config = config;
    this.cdp =
      deps.cdpClient ||
      new CdpClient({
        cdpHost: config.cdpHost,
        cdpPort: config.cdpPort,
        targetUrlHints: config.targetUrlHints,
      });

    this.pollIntervalMs = config.pollIntervalMs || 500;
    this.pollTimer = null;
    this.polling = false;
    this.modelMenuBusy = false;
    this.modelMenuQueue = Promise.resolve();
    this.lastVersion = -1;
    this.lastHash = '';
    this.missCount = 0;
    this.promptQueue = [];
    this.queueDispatching = false;
    this.state = createEmptyState();

    this.cdp.on('status', (status) => {
      this.emit('status', status);
    });

    this.cdp.on('connected', () => {
      this.lastVersion = -1;
      this.missCount = 0;
      this.installObserverAndRefresh().catch(() => {});
    });
  }

  async start() {
    this.startPolling();
    try {
      await this.cdp.connect();
    } catch {
      // CdpClient schedules automatic reconnects when IDE is not yet open.
    }
  }

  startPolling() {
    if (this.pollTimer) return;
    this.pollTimer = setInterval(() => {
      this.poll(false).catch(() => {});
    }, this.pollIntervalMs);
  }

  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  async installObserverAndRefresh() {
    if (this.cdp.state !== 'connected') return;
    try {
      await this.cdp.evaluate(buildInstallObserverScript());
    } catch {}
    await this.poll(true);
  }

  /**
   * Poll IDE DOM for changes and emit 'state' when updated.
   * @param {boolean} [force=false]
   */
  async poll(force = false) {
    if (this.polling || this.modelMenuBusy || this.cdp.state !== 'connected') {
      return this.state;
    }
    this.polling = true;
    let shouldSwitchTarget = false;
    try {
      const versionArg = force ? -1 : this.lastVersion;
      const raw = await this.cdp.evaluate(buildExtractStateScript(versionArg));
      if (!raw) {
        return this.state;
      }
      if (raw.unchanged && !force) {
        if (!this.state.hasContainer && !this.state.hasInput) {
          this.missCount += 1;
          if (this.missCount % 3 === 0 && typeof this.cdp.hasBetterTarget === 'function') {
            const check = await this.cdp.hasBetterTarget();
            if (check && check.found) {
              this.missCount = 0;
              shouldSwitchTarget = true;
            }
          }
        }
        return this.state;
      }

      if (typeof raw.version === 'number') {
        this.lastVersion = raw.version;
      }

      if (!raw.hasContainer && !raw.hasInput) {
        this.missCount += 1;
        if (this.missCount % 3 === 0 && typeof this.cdp.hasBetterTarget === 'function') {
          const check = await this.cdp.hasBetterTarget();
          if (check && check.found) {
            this.missCount = 0;
            shouldSwitchTarget = true;
            return this.state;
          }
        }
        if (this.missCount % 4 === 0) {
          await this.cdp.findBestContext().catch(() => {});
          await this.cdp.evaluate(buildInstallObserverScript()).catch(() => {});
        }
      } else {
        this.missCount = 0;
      }

      const sanitizedMessages = Array.isArray(raw.messages)
        ? raw.messages.map((m) => ({
            id: String(m.id || ''),
            role: m.role === 'user' ? 'user' : 'assistant',
            html: sanitizeHtml(m.html || ''),
            text: String(m.text || ''),
          }))
        : [];

      const nextState = {
        hasContainer: Boolean(raw.hasContainer),
        containerSelector: raw.containerSelector || null,
        hasInput: Boolean(raw.hasInput),
        inputSelector: raw.inputSelector || null,
        currentModel: raw.currentModel ? String(raw.currentModel) : null,
        currentWorkspace: raw.currentWorkspace ? String(raw.currentWorkspace) : null,
        usage: this.state.usage || null,
        promptQueue: this.promptQueue.map((q) => ({ ...q })),
        isGenerating: Boolean(raw.isGenerating),
        actions: Array.isArray(raw.actions)
          ? raw.actions.map((a) => ({
              id: String(a.id || ''),
              label: String(a.label || ''),
              category: String(a.category || 'approve'),
            }))
          : [],
        messages: sanitizedMessages,
        snapshotHtml: sanitizeHtml(raw.snapshotHtml || ''),
        updatedAt: raw.updatedAt || new Date().toISOString(),
      };

      const nextHash = hashStatePayload(nextState);
      if (nextHash !== this.lastHash) {
        this.lastHash = nextHash;
        this.state = nextState;
        this.emit('state', this.state);
      }
      this.maybeDispatchNextQueuedPrompt();
      return this.state;
    } catch {
      return this.state;
    } finally {
      this.polling = false;
      if (shouldSwitchTarget) {
        this.cdp.reconnect().catch(() => {});
      }
    }
  }

  async refresh() {
    if (this.cdp.state !== 'connected') {
      throw new Error('Antigravity IDE is not connected via CDP.');
    }
    return this.poll(true);
  }

  async reconnect() {
    this.lastVersion = -1;
    await this.cdp.reconnect();
    return this.getStatus();
  }

  emitQueueState() {
    const nextState = {
      ...this.state,
      promptQueue: this.promptQueue.map((q) => ({ ...q })),
    };
    this.state = nextState;
    this.lastHash = hashStatePayload(nextState);
    this.emit('state', this.state);
  }

  /**
   * Immediately inject and submit a prompt to the IDE chat input.
   * @param {string} text
   */
  async dispatchMessageNow(text) {
    const prep = await this.cdp.evaluate(buildPrepareInputScript());
    if (!prep || !prep.ok) {
      throw new Error(prep?.error || 'Could not locate chat input editor in IDE.');
    }

    let insertedViaCdp = false;
    try {
      await this.cdp.insertText(text);
      const readBack = await this.cdp.evaluate(buildReadInputTextScript());
      if (typeof readBack === 'string' && readBack.length > 0) {
        insertedViaCdp = true;
      }
    } catch {
      insertedViaCdp = false;
    }

    if (!insertedViaCdp) {
      const fallback = await this.cdp.evaluate(buildFallbackInsertTextScript(text));
      if (!fallback || !fallback.ok) {
        throw new Error(fallback?.error || 'Failed to insert text into chat input.');
      }
    }

    await sleep(80);

    const submitResult = await this.cdp.evaluate(buildSubmitScript());
    if (!submitResult || !submitResult.ok) {
      throw new Error(submitResult?.error || 'Failed to submit chat message.');
    }

    if (submitResult.method === 'enter') {
      await this.cdp.pressEnter().catch(() => {});
      await sleep(60);
      const remaining = await this.cdp.evaluate(buildReadInputTextScript()).catch(() => '');
      if (typeof remaining === 'string' && remaining.trim().length > 0) {
        await this.cdp.evaluate(buildDomEnterFallbackScript()).catch(() => {});
      }
    }

    setTimeout(() => {
      this.poll(true).catch(() => {});
    }, 200);

    return {
      ok: true,
      queued: false,
      method: submitResult.method,
    };
  }

  /**
   * Automatically dispatch the next queued prompt when IDE finishes generating and no actions block it.
   */
  maybeDispatchNextQueuedPrompt() {
    if (
      this.queueDispatching ||
      this.cdp.state !== 'connected' ||
      this.promptQueue.length === 0 ||
      this.state.isGenerating ||
      !this.state.hasInput ||
      (Array.isArray(this.state.actions) && this.state.actions.length > 0)
    ) {
      return;
    }

    this.queueDispatching = true;
    const nextItem = this.promptQueue.shift();
    this.emitQueueState();

    this.dispatchMessageNow(nextItem.text)
      .catch(() => {
        // Put the item back at the front so the user never loses their prompt
        this.promptQueue.unshift(nextItem);
        this.emitQueueState();
      })
      .finally(() => {
        this.queueDispatching = false;
      });
  }

  /**
   * Inject a text prompt into the IDE chat input, or queue it if IDE is currently generating.
   * @param {string} rawText
   * @param {{ force?: boolean }} [options]
   */
  async sendMessage(rawText, { force = false } = {}) {
    if (this.cdp.state !== 'connected') {
      throw new Error('Antigravity IDE is not connected via CDP.');
    }
    if (typeof rawText !== 'string') {
      throw new Error('Message text must be a string.');
    }
    const text = rawText.trim();
    if (!text) {
      throw new Error('Message cannot be empty.');
    }
    if (text.length > MAX_MESSAGE_LENGTH) {
      throw new Error(`Message exceeds maximum length (${MAX_MESSAGE_LENGTH} characters).`);
    }

    if (!force && (this.state.isGenerating || this.promptQueue.length > 0)) {
      const item = {
        id: `q-${crypto.randomBytes(6).toString('hex')}`,
        text,
        createdAt: new Date().toISOString(),
      };
      this.promptQueue.push(item);
      this.emitQueueState();
      return {
        ok: true,
        queued: true,
        item,
        queueLength: this.promptQueue.length,
      };
    }

    return this.dispatchMessageNow(text);
  }

  /**
   * Remove a queued prompt by ID.
   * @param {string} id
   */
  deleteQueuedPrompt(id) {
    const targetId = String(id || '').trim();
    const idx = this.promptQueue.findIndex((q) => q.id === targetId);
    if (idx === -1) {
      throw new Error('対象の順番待ちプロンプトが見つかりません。');
    }
    this.promptQueue.splice(idx, 1);
    this.emitQueueState();
    return { ok: true, id: targetId, queueLength: this.promptQueue.length };
  }

  /**
   * Force-execute a queued prompt immediately (stopping current generation if needed).
   * @param {string} id
   */
  async forceRunQueuedPrompt(id) {
    if (this.cdp.state !== 'connected') {
      throw new Error('Antigravity IDE is not connected via CDP.');
    }
    const targetId = String(id || '').trim();
    const idx = this.promptQueue.findIndex((q) => q.id === targetId);
    if (idx === -1) {
      throw new Error('対象の順番待ちプロンプトが見つかりません。');
    }
    const [item] = this.promptQueue.splice(idx, 1);
    this.emitQueueState();

    this.queueDispatching = true;
    try {
      const stopAct = Array.isArray(this.state.actions)
        ? this.state.actions.find((a) => a.category === 'stop')
        : null;
      if (this.state.isGenerating && stopAct) {
        await this.clickAction(stopAct.id, stopAct.label).catch(() => {});
        await sleep(350);
      }
      const res = await this.dispatchMessageNow(item.text);
      return { ...res, forced: true, id: targetId };
    } catch (err) {
      this.promptQueue.unshift(item);
      this.emitQueueState();
      throw err;
    } finally {
      this.queueDispatching = false;
    }
  }

  /**
   * Click an IDE action button (Approve / Reject / Stop).
   * @param {string} actionId
   * @param {string} [label]
   */
  async clickAction(actionId, label = '') {
    if (this.cdp.state !== 'connected') {
      throw new Error('Antigravity IDE is not connected via CDP.');
    }
    if (!actionId && !label) {
      throw new Error('Either actionId or label is required.');
    }

    const res = await this.cdp.evaluate(buildClickActionScript(actionId, label));
    if (!res || !res.ok) {
      throw new Error(res?.error || 'Failed to click action button.');
    }

    setTimeout(() => {
      this.poll(true).catch(() => {});
    }, 150);

    return res;
  }

  withModelMenuLock(fn) {
    const next = this.modelMenuQueue.then(async () => {
      this.modelMenuBusy = true;
      try {
        return await fn();
      } finally {
        this.modelMenuBusy = false;
      }
    });
    this.modelMenuQueue = next.catch(() => {});
    return next;
  }

  async closeModelMenuSafely() {
    try {
      const first = await this.cdp.evaluate(buildCloseModelMenuScript());
      if (first && first.closed === false) {
        await sleep(80);
        await this.cdp.evaluate(buildCloseModelMenuScript());
      }
    } catch {}
  }

  async openMenuPath(pathLabels) {
    let lastSubData = null;
    for (let level = 0; level < pathLabels.length; level++) {
      const label = pathLabels[level];
      const hoverRes = await this.cdp.evaluate(buildHoverMenuItemInLevelScript(level, label));
      if (!hoverRes || !hoverRes.ok) {
        throw new Error(hoverRes?.error || `Failed to open submenu for "${label}".`);
      }
      if (typeof this.cdp.moveMouse === 'function' && Number.isFinite(hoverRes.x) && Number.isFinite(hoverRes.y)) {
        await this.cdp.moveMouse(hoverRes.x, hoverRes.y).catch(() => {});
      }

      const expectedMenuCount = level + 2;
      let readyData = null;
      for (let attempt = 0; attempt < 6; attempt++) {
        await sleep(90);
        const sub = await this.cdp.evaluate(buildReadSubmenuAtLevelScript(expectedMenuCount));
        if (sub && sub.ready) {
          readyData = sub;
          break;
        }
      }
      if (!readyData) {
        throw new Error(`Submenu for "${label}" did not open.`);
      }
      lastSubData = readyData;
    }
    return lastSubData;
  }

  async listSubmenu(pathLabels) {
    if (this.cdp.state !== 'connected') {
      throw new Error('Antigravity IDE is not connected via CDP.');
    }
    const cleanPath = Array.isArray(pathLabels) ? pathLabels.map((p) => String(p).trim()).filter(Boolean) : [];
    if (cleanPath.length === 0) {
      return this.listModels();
    }

    return this.withModelMenuLock(async () => {
      const opened = await this.cdp.evaluate(buildOpenModelMenuScript());
      if (!opened || !opened.ok) {
        throw new Error(opened?.error || 'Model selector trigger not found.');
      }

      try {
        await sleep(220);
        const subData = await this.openMenuPath(cleanPath);
        return {
          path: cleanPath,
          kind: subData?.kind || 'models',
          items: Array.isArray(subData?.items) ? subData.items : [],
        };
      } finally {
        await this.closeModelMenuSafely();
      }
    });
  }

  async openEffortSubmenu(index, label) {
    const focusRes = await this.cdp.evaluate(buildFocusModelRowScript(index, label));
    if (!focusRes || !focusRes.ok) {
      throw new Error(focusRes?.error || 'Failed to focus model row.');
    }
    if (typeof this.cdp.moveMouse === 'function' && Number.isFinite(focusRes.x) && Number.isFinite(focusRes.y)) {
      await this.cdp.moveMouse(focusRes.x, focusRes.y).catch(() => {});
    }
    for (let attempt = 0; attempt < 5; attempt++) {
      await sleep(90);
      const sub = await this.cdp.evaluate(buildReadEffortSubmenuScript());
      if (sub && Array.isArray(sub.efforts) && sub.efforts.length > 0) {
        return sub.efforts;
      }
    }
    return [];
  }

  /**
   * Open the IDE model selector menu briefly, read available options/toggles, and close it.
   */
  async listModels() {
    if (this.cdp.state !== 'connected') {
      throw new Error('Antigravity IDE is not connected via CDP.');
    }

    return this.withModelMenuLock(async () => {
      const opened = await this.cdp.evaluate(buildOpenModelMenuScript());
      if (!opened || !opened.ok) {
        throw new Error(opened?.error || 'Model selector trigger not found.');
      }

      try {
        await sleep(220);
        const menuData = await this.cdp.evaluate(buildReadModelMenuScript());
        return {
          currentModel: menuData?.currentModel || opened.currentModel || this.state.currentModel,
          items: Array.isArray(menuData?.items) ? menuData.items : [],
        };
      } finally {
        await this.closeModelMenuSafely();
      }
    });
  }

  /**
   * Read available effort levels (Low / Medium / High / Extra High) for a model row.
   * @param {{ index?: number, label?: string }} target
   */
  async listModelEfforts({ index, label = '' } = {}) {
    if (this.cdp.state !== 'connected') {
      throw new Error('Antigravity IDE is not connected via CDP.');
    }
    if (!index && !label) {
      throw new Error('Either model index or label is required.');
    }

    return this.withModelMenuLock(async () => {
      const opened = await this.cdp.evaluate(buildOpenModelMenuScript());
      if (!opened || !opened.ok) {
        throw new Error(opened?.error || 'Model selector trigger not found.');
      }

      try {
        await sleep(220);
        await this.cdp.evaluate(buildReadModelMenuScript());
        const efforts = await this.openEffortSubmenu(index, label);
        return { label, efforts };
      } finally {
        await this.closeModelMenuSafely();
      }
    });
  }

  /**
   * Open the IDE model selector menu and click the chosen model, effort level, or Orchestrator path.
   * @param {{ index?: number, label?: string, effort?: string, path?: string[] }} selection
   */
  async selectModel({ index, label = '', effort = '', path = null } = {}) {
    if (this.cdp.state !== 'connected') {
      throw new Error('Antigravity IDE is not connected via CDP.');
    }
    const cleanPath = Array.isArray(path) ? path.map((p) => String(p).trim()).filter(Boolean) : [];
    if (!index && !label && cleanPath.length === 0) {
      throw new Error('Either model index, label, or path is required.');
    }

    return this.withModelMenuLock(async () => {
      const opened = await this.cdp.evaluate(buildOpenModelMenuScript());
      if (!opened || !opened.ok) {
        throw new Error(opened?.error || 'Model selector trigger not found.');
      }

      try {
        await sleep(220);

        let clicked;
        if (cleanPath.length > 0) {
          await this.openMenuPath(cleanPath);
          const targetOption = effort && String(effort).trim() ? String(effort).trim() : String(label).trim();
          if (!targetOption) {
            throw new Error('Target option or effort is required for submenu selection.');
          }
          clicked = await this.cdp.evaluate(buildClickSubmenuItemScript(targetOption));
        } else if (effort && String(effort).trim()) {
          await this.cdp.evaluate(buildReadModelMenuScript());
          const efforts = await this.openEffortSubmenu(index, label);
          if (efforts.length === 0) {
            throw new Error(`No effort submenu options found for "${label}".`);
          }
          clicked = await this.cdp.evaluate(buildClickEffortOptionScript(effort));
        } else {
          await this.cdp.evaluate(buildReadModelMenuScript());
          clicked = await this.cdp.evaluate(buildClickModelOptionScript(index, label));
        }

        if (!clicked || !clicked.ok) {
          throw new Error(clicked?.error || 'Failed to select model option.');
        }

        await sleep(180);
        await this.closeModelMenuSafely();
        this.modelMenuBusy = false;
        const latestState = await this.poll(true);

        const displayName =
          cleanPath.length > 0
            ? `${cleanPath.join(' › ')} (${clicked.clickedLabel})`
            : effort
              ? `${label} (${clicked.clickedLabel})`
              : clicked.clickedLabel;

        return {
          ok: true,
          clickedLabel: displayName,
          kind: clicked.kind || 'option',
          currentModel: latestState?.currentModel || null,
        };
      } finally {
        await this.closeModelMenuSafely();
      }
    });
  }

  /**
   * Read Gemini hourly (5-hour) and weekly usage limit percentages from the IDE Usage modal.
   * @param {{ force?: boolean }} [options]
   */
  async getUsage({ force = false } = {}) {
    if (this.cdp.state !== 'connected') {
      throw new Error('Antigravity IDE is not connected via CDP.');
    }

    const cached = this.state.usage;
    if (!force && cached && cached.fetchedAt) {
      const ageMs = Date.now() - Date.parse(cached.fetchedAt);
      if (Number.isFinite(ageMs) && ageMs < 60_000) {
        return cached;
      }
    }

    return this.withModelMenuLock(async () => {
      let openedDialogByUs = false;
      try {
        let parsed = await this.cdp.evaluate(buildReadUsageScript());

        if (!parsed || !parsed.ready) {
          const opened = await this.cdp.evaluate(buildOpenModelMenuScript());
          if (!opened || !opened.ok) {
            throw new Error(opened?.error || 'Model selector trigger not found.');
          }
          await sleep(220);

          const clicked = await this.cdp.evaluate(buildClickViewUsageScript());
          if (!clicked || !clicked.ok) {
            throw new Error(clicked?.error || 'View Usage button not found.');
          }
          openedDialogByUs = true;

          for (let attempt = 0; attempt < 12; attempt++) {
            await sleep(200);
            const readRes = await this.cdp.evaluate(buildReadUsageScript());
            if (readRes && readRes.ready) {
              parsed = readRes;
              break;
            }
          }
        }

        // Fallback: if View Usage opened in another CDP target (e.g. workbench Settings tab or webview), scan other targets
        if ((!parsed || !parsed.ready) && typeof this.cdp.listTargets === 'function') {
          const otherParsed = await this.scanOtherTargetsForUsage().catch(() => null);
          if (otherParsed && otherParsed.ready) {
            parsed = otherParsed;
          }
        }

        const usage = {
          available: Boolean(parsed && parsed.ready),
          hourlyPercent: typeof parsed?.hourlyPercent === 'number' ? parsed.hourlyPercent : null,
          weeklyPercent: typeof parsed?.weeklyPercent === 'number' ? parsed.weeklyPercent : null,
          hourly: parsed?.hourly || null,
          weekly: parsed?.weekly || null,
          rawSummary: parsed?.rawSummary || '',
          fetchedAt: parsed?.fetchedAt || new Date().toISOString(),
        };

        const nextState = {
          ...this.state,
          usage,
        };
        this.state = nextState;
        this.lastHash = hashStatePayload(nextState);
        this.emit('state', this.state);
        return usage;
      } finally {
        if (openedDialogByUs) {
          try {
            await this.cdp.evaluate(buildCloseUsageModalScript());
          } catch {}
        }
        await this.closeModelMenuSafely();
      }
    });
  }

  /**
   * Probe other CDP targets (workbench page, settings webview, etc.) for Usage/Quota DOM.
   */
  async scanOtherTargetsForUsage() {
    const targets = await this.cdp.listTargets();
    const currentId = this.cdp.targetInfo?.id || null;
    const candidates = targets.filter(
      (t) =>
        t &&
        t.id !== currentId &&
        t.webSocketDebuggerUrl &&
        !String(t.url || '').startsWith('devtools://') &&
        (t.type === 'page' || t.type === 'iframe' || t.type === 'webview' || !t.type)
    );

    const script = buildReadUsageScript();
    for (const t of candidates) {
      const probe = new CdpClient({
        cdpHost: this.config.cdpHost,
        cdpPort: this.config.cdpPort,
        requestTimeoutMs: 2500,
      });
      try {
        await probe.openWebSocket(t.webSocketDebuggerUrl);
        await probe.sendCommand('Runtime.enable');
        await sleep(120);
        const ctxIds = Array.from(probe.contexts.keys());
        const evalTargets = ctxIds.length > 0 ? ctxIds : [undefined];
        for (const ctxId of evalTargets) {
          try {
            const res = await probe.evaluate(script, { contextId: ctxId });
            if (res && res.ready) {
              return res;
            }
          } catch {}
        }
      } catch {
        // Ignore unreachable targets
      } finally {
        probe.close();
      }
    }
    return null;
  }

  async listConversations() {
    if (this.cdp.state !== 'connected') {
      throw new Error('Antigravity IDE is not connected via CDP.');
    }
    const res = await this.cdp.evaluate(buildListConversationsScript());
    return {
      conversations: Array.isArray(res?.conversations) ? res.conversations : [],
    };
  }

  async selectConversation({ id = '', href = '' } = {}) {
    if (this.cdp.state !== 'connected') {
      throw new Error('Antigravity IDE is not connected via CDP.');
    }
    if (!id && !href) {
      throw new Error('Conversation id or href is required.');
    }
    const res = await this.cdp.evaluate(buildSelectConversationScript(id, href));
    if (!res || !res.ok) {
      throw new Error(res?.error || 'Failed to switch conversation.');
    }
    setTimeout(() => {
      this.poll(true).catch(() => {});
    }, 250);
    return res;
  }

  async newConversation() {
    if (this.cdp.state !== 'connected') {
      throw new Error('Antigravity IDE is not connected via CDP.');
    }
    const res = await this.cdp.evaluate(buildNewConversationScript());
    if (!res || !res.ok) {
      throw new Error(res?.error || 'Failed to start new conversation.');
    }
    setTimeout(() => {
      this.poll(true).catch(() => {});
    }, 250);
    return res;
  }


  /**
   * Run a callback against the Antigravity IDE workbench page CDP target (parent of the chat iframe).
   * @template T
   * @param {(client: CdpClient) => Promise<T>} fn
   * @returns {Promise<T | null>}
   */
  async withWorkbenchTarget(fn) {
    if (this.cdp.state !== 'connected' || typeof this.cdp.listTargets !== 'function') {
      return null;
    }

    const targets = await this.cdp.listTargets().catch(() => []);
    const pageTargets = targets.filter(
      (t) =>
        t &&
        t.webSocketDebuggerUrl &&
        !String(t.url || '').startsWith('devtools://') &&
        t.type === 'page'
    );
    if (pageTargets.length === 0) {
      return null;
    }

    const preferred =
      pageTargets.find((t) => String(t.url || '').toLowerCase().includes('workbench')) || pageTargets[0];

    if (this.cdp.targetInfo && this.cdp.targetInfo.id === preferred.id) {
      return fn(this.cdp);
    }

    const probe = new CdpClient({
      cdpHost: this.config.cdpHost,
      cdpPort: this.config.cdpPort,
      requestTimeoutMs: 3000,
    });
    try {
      await probe.openWebSocket(preferred.webSocketDebuggerUrl);
      await probe.sendCommand('Runtime.enable');
      await sleep(100);
      return await fn(probe);
    } catch {
      return null;
    } finally {
      probe.close();
    }
  }

  /**
   * Check whether the Antigravity IDE workbench has dirty (unsaved) editor tabs
   * or a currently visible "Do you want to save?" dialog.
   */
  async checkWorkbenchUnsavedState() {
    if (this.cdp.state !== 'connected') {
      return { connected: false, dirtyFiles: [], hasDialog: false, dialog: null };
    }
    const result = await this.withWorkbenchTarget(async (client) => {
      return client.evaluate(buildInspectWorkbenchUnsavedScript(), { contextId: null });
    });
    if (!result || typeof result !== 'object') {
      return { connected: true, dirtyFiles: [], hasDialog: false, dialog: null };
    }
    return {
      connected: true,
      dirtyFiles: Array.isArray(result.dirtyFiles) ? result.dirtyFiles : [],
      hasDialog: Boolean(result.hasDialog),
      dialog: result.dialog || null,
    };
  }

  /**
   * Resolve unsaved changes or an open save dialog in the Antigravity IDE workbench.
   * @param {'save' | 'discard' | 'cancel'} action
   */
  async resolveWorkbenchUnsavedState(action) {
    if (this.cdp.state !== 'connected') {
      return { ok: false, action, remainingDirtyFiles: [], hasDialog: false, dialog: null };
    }

    const resolved = await this.withWorkbenchTarget(async (client) => {
      const initial = await client.evaluate(buildInspectWorkbenchUnsavedScript(), { contextId: null });

      if (initial && initial.hasDialog) {
        const clicked = await client.evaluate(buildClickWorkbenchDialogButtonScript(action), { contextId: null });
        await sleep(300);
        const after = await client.evaluate(buildInspectWorkbenchUnsavedScript(), { contextId: null });
        return {
          ok: Boolean(clicked && clicked.ok),
          handledVia: 'dialog',
          clickedLabel: clicked?.clickedLabel || null,
          remainingDirtyFiles: Array.isArray(after?.dirtyFiles) ? after.dirtyFiles : [],
          hasDialog: Boolean(after?.hasDialog),
          dialog: after?.dialog || null,
        };
      }

      if (action === 'cancel') {
        return {
          ok: true,
          handledVia: 'noop',
          remainingDirtyFiles: Array.isArray(initial?.dirtyFiles) ? initial.dirtyFiles : [],
          hasDialog: false,
          dialog: null,
        };
      }

      let current = initial || { dirtyFiles: [], hasDialog: false, dialog: null };
      const maxSteps = Math.min(Math.max((current.dirtyFiles?.length || 0) + 2, 1), 20);

      for (let step = 0; step < maxSteps; step++) {
        if (!Array.isArray(current.dirtyFiles) || current.dirtyFiles.length === 0) {
          break;
        }
        const beforeCount = current.dirtyFiles.length;
        const focused = await client.evaluate(buildFocusDirtyTabScript(0), { contextId: null });
        if (!focused || !focused.ok) break;
        await sleep(140);

        if (action === 'save') {
          // Ctrl+S (modifiers: 2 = Ctrl in CDP Input.dispatchKeyEvent)
          await client.pressKey('s', 'KeyS', 83, 2);
          await sleep(320);
        } else if (action === 'discard') {
          // Open Command Palette (F1) -> File: Revert File -> Enter
          await client.pressKey('F1', 'F1', 112);
          await sleep(260);
          await client.insertText('File: Revert File');
          await sleep(260);
          await client.pressEnter();
          await sleep(350);
          const maybeConfirm = await client.evaluate(buildInspectWorkbenchUnsavedScript(), { contextId: null });
          if (maybeConfirm && maybeConfirm.hasDialog) {
            await client.evaluate(buildClickWorkbenchDialogButtonScript('revert'), { contextId: null });
            await sleep(250);
          }
        }

        const next = await client.evaluate(buildInspectWorkbenchUnsavedScript(), { contextId: null });
        if (!next || next.hasDialog) {
          current = next || current;
          break;
        }
        if ((next.dirtyFiles?.length || 0) >= beforeCount) {
          current = next;
          break;
        }
        current = next;
      }

      return {
        ok: (current.dirtyFiles?.length || 0) === 0 && !current.hasDialog,
        handledVia: action === 'save' ? 'save_shortcut' : 'revert_command',
        remainingDirtyFiles: Array.isArray(current.dirtyFiles) ? current.dirtyFiles : [],
        hasDialog: Boolean(current.hasDialog),
        dialog: current.dialog || null,
      };
    });

    if (!resolved) {
      return { ok: false, action, remainingDirtyFiles: [], hasDialog: false, dialog: null };
    }
    return { action, ...resolved };
  }

  scheduleTargetRescan(preferredWorkspacePath = null) {
    if (preferredWorkspacePath && typeof this.cdp.setPreferredWorkspace === 'function') {
      this.cdp.setPreferredWorkspace(preferredWorkspacePath);
    }
    for (const delay of [1500, 3500, 6000, 9000]) {
      setTimeout(async () => {
        try {
          if (typeof this.cdp.hasBetterTarget === 'function') {
            const check = await this.cdp.hasBetterTarget();
            if (check && check.found) {
              await this.cdp.reconnect();
              return;
            }
          }
          await this.poll(true);
        } catch {}
      }, delay);
    }
  }

  getStatus() {
    return this.cdp.getStatus();
  }

  getState() {
    return this.state;
  }

  stop() {
    this.stopPolling();
    this.cdp.close();
  }
}
