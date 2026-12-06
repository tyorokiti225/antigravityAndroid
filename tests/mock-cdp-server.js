import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { WebSocketServer } from 'ws';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function matchSingleCompound(node, compound) {
  if (!node || node.nodeType !== 1) return false;
  let rest = compound.trim();
  if (!rest) return false;

  const tagMatch = rest.match(/^[a-zA-Z0-9_-]+/);
  if (tagMatch) {
    if (node.tagName.toLowerCase() !== tagMatch[0].toLowerCase()) return false;
    rest = rest.slice(tagMatch[0].length);
  }

  while (rest.length > 0) {
    if (rest.startsWith('#')) {
      const m = rest.match(/^#([a-zA-Z0-9_-]+)/);
      if (!m) return false;
      if (node.id !== m[1]) return false;
      rest = rest.slice(m[0].length);
    } else if (rest.startsWith('.')) {
      const m = rest.match(/^\.([a-zA-Z0-9_-]+)/);
      if (!m) return false;
      const classes = (node.className || '').split(/\s+/).filter(Boolean);
      if (!classes.includes(m[1])) return false;
      rest = rest.slice(m[0].length);
    } else if (rest.startsWith('[')) {
      const end = rest.indexOf(']');
      if (end === -1) return false;
      const expr = rest.slice(1, end).trim();
      rest = rest.slice(end + 1);

      const eqMatch = expr.match(
        /^([a-zA-Z0-9_:-]+)\s*(\*?=)\s*(?:"([^"]*)"|'([^']*)'|([^\s]+))(\s+i)?$/
      );
      if (eqMatch) {
        const attrName = eqMatch[1].toLowerCase();
        const op = eqMatch[2];
        const target = eqMatch[3] ?? eqMatch[4] ?? eqMatch[5] ?? '';
        const caseInsensitive = Boolean(eqMatch[6]);
        const actual = node.getAttribute(attrName);
        if (actual === null) return false;
        const a = caseInsensitive ? actual.toLowerCase() : actual;
        const b = caseInsensitive ? target.toLowerCase() : target;
        if (op === '=' && a !== b) return false;
        if (op === '*=' && !a.includes(b)) return false;
      } else {
        if (!node.hasAttribute(expr.toLowerCase())) return false;
      }
    } else {
      return false;
    }
  }
  return true;
}

function matchSelectorPart(node, selector) {
  const tokens = selector.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return false;
  if (!matchSingleCompound(node, tokens[tokens.length - 1])) return false;
  let current = node.parentNode;
  for (let i = tokens.length - 2; i >= 0; i--) {
    let found = false;
    while (current) {
      if (matchSingleCompound(current, tokens[i])) {
        found = true;
        current = current.parentNode;
        break;
      }
      current = current.parentNode;
    }
    if (!found) return false;
  }
  return true;
}

function matchSelectorList(node, selectorList) {
  return selectorList
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .some((part) => matchSelectorPart(node, part));
}

class MockNode {
  constructor(tagName, attrs = {}, text = '') {
    this.nodeType = 1;
    this.tagName = tagName.toUpperCase();
    this.attributes = new Map();
    this.children = [];
    this.parentNode = null;
    this._text = text;
    this._rawHtml = null;
    this.value = '';
    this.disabled = false;
    this.listeners = new Map();

    for (const [k, v] of Object.entries(attrs)) {
      this.setAttribute(k, v);
    }
  }

  get id() {
    return this.getAttribute('id') || '';
  }

  set id(v) {
    this.setAttribute('id', v);
  }

  get className() {
    return this.getAttribute('class') || '';
  }

  set className(v) {
    this.setAttribute('class', v);
  }

  get isContentEditable() {
    return this.getAttribute('contenteditable') === 'true';
  }

  getAttribute(name) {
    const key = String(name).toLowerCase();
    return this.attributes.has(key) ? this.attributes.get(key) : null;
  }

  setAttribute(name, value) {
    const key = String(name).toLowerCase();
    if (key === 'disabled') {
      this.disabled = value !== false && value !== 'false';
    }
    this.attributes.set(key, String(value));
  }

  removeAttribute(name) {
    const key = String(name).toLowerCase();
    if (key === 'disabled') this.disabled = false;
    this.attributes.delete(key);
  }

  hasAttribute(name) {
    return this.attributes.has(String(name).toLowerCase());
  }

  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  remove() {
    if (!this.parentNode) return;
    const idx = this.parentNode.children.indexOf(this);
    if (idx !== -1) this.parentNode.children.splice(idx, 1);
    this.parentNode = null;
  }

  replaceWith(newNode) {
    if (!this.parentNode) return;
    const idx = this.parentNode.children.indexOf(this);
    if (idx !== -1) {
      newNode.parentNode = this.parentNode;
      this.parentNode.children.splice(idx, 1, newNode);
      this.parentNode = null;
    }
  }

  cloneNode(deep = false) {
    const attrs = Object.fromEntries(this.attributes.entries());
    const copy = new MockNode(this.tagName, attrs, this._text);
    copy._rawHtml = this._rawHtml;
    copy.value = this.value;
    copy.disabled = this.disabled;
    if (deep) {
      for (const child of this.children) {
        copy.appendChild(child.cloneNode(true));
      }
    }
    return copy;
  }

  get textContent() {
    if (this._rawHtml !== null) {
      return this._rawHtml.replace(/<[^>]+>/g, '');
    }
    if (this.children.length === 0) return this._text;
    return [this._text, ...this.children.map((c) => c.textContent)].filter(Boolean).join('\n');
  }

  set textContent(v) {
    this.children = [];
    this._rawHtml = null;
    this._text = String(v);
  }

  get innerText() {
    return this.textContent;
  }

  set innerText(v) {
    this.textContent = v;
  }

  get innerHTML() {
    if (this._rawHtml !== null) return this._rawHtml;
    const childHtml = this.children.map((c) => c.outerHTML).join('');
    return escapeHtml(this._text) + childHtml;
  }

  get outerHTML() {
    const tag = this.tagName.toLowerCase();
    const attrs = Array.from(this.attributes.entries())
      .map(([k, v]) => ` ${k}="${escapeHtml(v)}"`)
      .join('');
    return `<${tag}${attrs}>${this.innerHTML}</${tag}>`;
  }

  matches(selectorList) {
    return matchSelectorList(this, selectorList);
  }

  closest(selectorList) {
    let cur = this;
    while (cur) {
      if (matchSelectorList(cur, selectorList)) return cur;
      cur = cur.parentNode;
    }
    return null;
  }

  contains(other) {
    let cur = other;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentNode;
    }
    return false;
  }

  querySelectorAll(selectorList) {
    const results = [];
    const walk = (node) => {
      for (const child of node.children) {
        if (matchSelectorList(child, selectorList)) {
          results.push(child);
        }
        walk(child);
      }
    };
    walk(this);
    return results;
  }

  querySelector(selectorList) {
    return this.querySelectorAll(selectorList)[0] || null;
  }

  getBoundingClientRect() {
    return { width: 320, height: 40, top: 0, left: 0, right: 320, bottom: 40 };
  }

  scrollIntoView() {}

  focus() {
    if (this._ownerDocument) {
      this._ownerDocument.activeElement = this;
    }
  }

  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }

  dispatchEvent(event) {
    const list = this.listeners.get(event.type) || [];
    for (const fn of list) {
      fn.call(this, event);
    }
    if (event.bubbles && this.parentNode) {
      this.parentNode.dispatchEvent(event);
    }
    return true;
  }

  click() {
    this.dispatchEvent({ type: 'click', bubbles: true, cancelable: true });
  }
}

/**
 * Create a mock Antigravity IDE CDP server mirroring the multi-target iframe structure.
 */
export function createMockCdpServer({ port = 0, host = '127.0.0.1', delayChatIframe = false } = {}) {
  let chatIframeEnabled = !delayChatIframe;
  const rootBody = new MockNode('body');
  const conversationView = new MockNode('div', { 'data-testid': 'conversation-view' });
  const viewport = new MockNode('div', { 'data-testid': 'autoscroll-viewport' });
  const actionContainer = new MockNode('div', { class: 'action-row' });
  const inputWrapper = new MockNode('div', { 'data-testid': 'agent-input-box' });
  const inputBox = new MockNode('div', {
    contenteditable: 'true',
    role: 'combobox',
    'aria-label': 'Message input',
  });

  let orchestratorEnabled = true;
  let activeModelName = 'Gemini 4 Neon';
  let activeEffort = 'High';
  const availableModels = ['Gemini 4 Neon', 'Gemini 4 Carbon', 'Gemini 4 Flash'];
  const availableEfforts = ['Low', 'Medium', 'High', 'Extra High'];

  function formatModelTriggerLabel() {
    return orchestratorEnabled
      ? `Orchestrator ${activeModelName} ${activeEffort}`
      : `${activeModelName} ${activeEffort}`;
  }

  const modelTrigger = new MockNode(
    'button',
    {
      'data-testid': 'model-selector-trigger',
      'aria-haspopup': 'menu',
      'aria-expanded': 'false',
    },
    formatModelTriggerLabel()
  );

  const sendButton = new MockNode(
    'button',
    { 'data-testid': 'input-send-button', 'aria-label': 'Send' },
    'Send'
  );

  const sidebar = new MockNode('div', { 'data-testid': 'conversation-list-sidebar' });
  const convRow1 = new MockNode(
    'a',
    {
      'data-testid': 'conversation-row-sidebar',
      href: '/c/mock-conv?workspaceUri=file%3A%2F%2F%2FC%3A%2Fxampp%2Fhtdocs%2Fantigravityanroid',
    },
    'Mock Current Conversation'
  );
  const convRow2 = new MockNode(
    'a',
    {
      'data-testid': 'conversation-row-sidebar',
      href: '/c/other-conv?workspaceUri=file%3A%2F%2F%2FC%3A%2Fxampp%2Fhtdocs%2Fantigravityanroid',
    },
    'Previous Conversation'
  );
  sidebar.appendChild(convRow1);
  sidebar.appendChild(convRow2);

  const newConvBtn = new MockNode(
    'button',
    { 'data-testid': 'extension-new-conversation', 'aria-label': 'New Conversation' },
    'New'
  );
  let newConvCount = 0;
  newConvBtn.addEventListener('click', () => {
    newConvCount += 1;
    viewport.children = [];
    notifyMutation();
  });

  inputWrapper.appendChild(inputBox);
  inputWrapper.appendChild(modelTrigger);
  inputWrapper.appendChild(sendButton);
  conversationView.appendChild(newConvBtn);
  conversationView.appendChild(viewport);
  conversationView.appendChild(actionContainer);
  conversationView.appendChild(inputWrapper);
  rootBody.appendChild(sidebar);
  rootBody.appendChild(conversationView);

  const mockDocument = {
    title: 'Mock Workspace - Antigravity',
    body: rootBody,
    activeElement: null,
    querySelectorAll: (sel) => rootBody.querySelectorAll(sel),
    querySelector: (sel) => rootBody.querySelector(sel),
    createElement: (tag) => new MockNode(tag),
    createRange: () => ({
      selectNodeContents: () => {},
      collapse: () => {},
    }),
    execCommand: () => false,
    dispatchEvent: (ev) => {
      if (ev?.type === 'keydown' && ev.key === 'Escape') {
        closeMenu();
      }
      return true;
    },
  };

  function bindOwner(node) {
    node._ownerDocument = mockDocument;
    for (const c of node.children) bindOwner(c);
  }

  const observers = [];
  let mutationCounter = 0;

  function notifyMutation() {
    mutationCounter += 1;
    for (const obs of observers) {
      try {
        obs.callback([]);
      } catch {}
    }
  }

  let openMenuNode = null;
  let openSubmenuNodes = [];
  let openUsageDialogNode = null;

  function closeUsageDialog() {
    if (openUsageDialogNode) {
      openUsageDialogNode.remove();
      openUsageDialogNode = null;
      notifyMutation();
    }
  }

  function renderUsageDialog() {
    closeUsageDialog();
    const dialog = new MockNode('div', { role: 'dialog', 'aria-label': 'Models & Usage' });
    const closeBtn = new MockNode('button', { 'aria-label': 'Close' }, 'Close');
    closeBtn.addEventListener('click', () => closeUsageDialog());
    const content = new MockNode(
      'div',
      {},
      [
        'Models & Usage',
        'Gemini Models',
        'Five Hour Limit Remaining',
        '78%',
        'Resets in 2h 15m',
        'Weekly Limit Remaining',
        '64%',
        'Resets in 4d 3h',
        'Claude and GPT models',
        'Five Hour Limit Remaining',
        '95%',
        'Weekly Limit Remaining',
        '90%',
      ].join('\n')
    );
    dialog.appendChild(closeBtn);
    dialog.appendChild(content);
    openUsageDialogNode = dialog;
    rootBody.appendChild(dialog);
    bindOwner(dialog);
    notifyMutation();
  }
  function clearSubmenusFrom(startIndex = 0) {
    while (openSubmenuNodes.length > startIndex) {
      const node = openSubmenuNodes.pop();
      node.remove();
    }
  }
  function closeMenu() {
    clearSubmenusFrom(0);
    if (openMenuNode) {
      openMenuNode.remove();
      openMenuNode = null;
    }
    modelTrigger.setAttribute('aria-expanded', 'false');
    notifyMutation();
  }

  function renderEffortSubmenu(modelName, isOrchestrator, levelIdx) {
    clearSubmenusFrom(levelIdx);
    const sub = new MockNode('div', { role: 'menu' });
    for (const ef of availableEfforts) {
      const radio = new MockNode(
        'div',
        {
          role: 'menuitemradio',
          'aria-checked': String(
            orchestratorEnabled === isOrchestrator && activeModelName === modelName && activeEffort === ef
          ),
        },
        ef
      );
      radio.addEventListener('click', () => {
        orchestratorEnabled = isOrchestrator;
        activeModelName = modelName;
        activeEffort = ef;
        modelTrigger.textContent = formatModelTriggerLabel();
        closeMenu();
      });
      sub.appendChild(radio);
    }
    openSubmenuNodes.push(sub);
    rootBody.appendChild(sub);
    bindOwner(sub);
    notifyMutation();
  }

  function renderOrchestratorSubmenu() {
    clearSubmenusFrom(0);
    const sub = new MockNode('div', { role: 'menu' });
    for (const modelName of ['Gemini 4 Neon', 'Gemini 4 Carbon']) {
      const row = new MockNode(
        'div',
        {
          role: 'menuitem',
          'data-testid': 'orchestrator-picker-row',
          'aria-haspopup': 'menu',
        },
        `${modelName}\n${activeEffort}`
      );
      row.addEventListener('mouseenter', () => renderEffortSubmenu(modelName, true, 1));
      sub.appendChild(row);
    }
    openSubmenuNodes.push(sub);
    rootBody.appendChild(sub);
    bindOwner(sub);
    notifyMutation();
  }

  function renderModelMenu() {
    closeMenu();
    const menu = new MockNode('div', { role: 'menu' });

    const orchItem = new MockNode(
      'div',
      {
        role: 'menuitem',
        'data-testid': 'model-selector-orchestrator',
        'data-model-label': 'Orchestrator',
        'aria-haspopup': 'menu',
      },
      'Orchestrator\nGemini 4 Neon High'
    );
    orchItem.addEventListener('mouseenter', () => renderOrchestratorSubmenu());
    menu.appendChild(orchItem);

    for (const modelName of availableModels) {
      const item = new MockNode(
        'div',
        {
          role: 'menuitem',
          'data-testid': 'model-selector-effort-group-row',
          'aria-haspopup': 'menu',
        },
        `${modelName}\n${activeEffort}`
      );
      item.addEventListener('mouseenter', () => renderEffortSubmenu(modelName, false, 0));
      menu.appendChild(item);
    }

    const viewUsageBtn = new MockNode(
      'button',
      {
        'data-testid': 'model-selector-view-usage',
      },
      'View Usage'
    );
    viewUsageBtn.addEventListener('click', () => {
      closeMenu();
      renderUsageDialog();
    });
    menu.appendChild(viewUsageBtn);

    openMenuNode = menu;
    rootBody.appendChild(menu);
    bindOwner(menu);
    modelTrigger.setAttribute('aria-expanded', 'true');
    notifyMutation();
  }

  modelTrigger.addEventListener('click', () => {
    if (openMenuNode) {
      closeMenu();
    } else {
      renderModelMenu();
    }
  });

  function addMessage({ id, role, html, text }) {
    const testid = role === 'user' ? 'user-message' : 'agent-response';
    const item = new MockNode('div', {
      'data-testid': testid,
      'data-message-id': id,
    });
    const content = new MockNode('div', {
      'data-testid': role === 'user' ? 'user-message-content' : 'planner-response-text',
    });
    if (html) {
      content._rawHtml = html;
    } else {
      content.textContent = text || '';
    }
    item.appendChild(content);
    viewport.appendChild(item);
    bindOwner(item);
    notifyMutation();
    return item;
  }

  function setActions(specs) {
    actionContainer.children = [];
    for (const spec of specs) {
      const attrs = spec.testId ? { 'data-testid': spec.testId } : {};
      const btn = new MockNode('button', attrs, spec.label);
      btn.addEventListener('click', () => {
        handleActionClick(spec.label);
      });
      actionContainer.appendChild(btn);
    }
    bindOwner(actionContainer);
    notifyMutation();
  }

  const receivedMessages = [];
  const clickedActions = [];

  function handleActionClick(label) {
    clickedActions.push(label);
    const lower = label.toLowerCase();
    if (lower.includes('approve') || lower.includes('allow')) {
      setActions([]);
      addMessage({
        id: `msg-${Date.now()}-approved`,
        role: 'assistant',
        html: `<p>承認されました（<code>${escapeHtml(label)}</code>）。処理を実行完了しました。</p>`,
      });
    } else if (lower.includes('reject') || lower.includes('deny')) {
      setActions([]);
      addMessage({
        id: `msg-${Date.now()}-rejected`,
        role: 'assistant',
        html: `<p>拒否されました（<code>${escapeHtml(label)}</code>）。処理を中断しました。</p>`,
      });
    } else if (lower.includes('stop')) {
      sendButton.disabled = false;
      sendButton.removeAttribute('aria-disabled');
      setActions([]);
      addMessage({
        id: `msg-${Date.now()}-stopped`,
        role: 'assistant',
        html: `<p>生成を停止しました。</p>`,
      });
    }
  }

  function handleSubmittedPrompt(promptText) {
    const clean = String(promptText || '').trim();
    if (!clean) return;
    receivedMessages.push(clean);
    inputBox.textContent = '';

    addMessage({
      id: `msg-user-${receivedMessages.length}`,
      role: 'user',
      html: `<p>${escapeHtml(clean)}</p>`,
    });

    addMessage({
      id: `msg-ai-${receivedMessages.length}`,
      role: 'assistant',
      html: `<p>「${escapeHtml(clean)}」を受信しました。以下のコマンドを実行してよいですか？</p><pre><code>npm test -- --reporter=spec</code></pre>`,
    });

    setActions([{ label: 'Approve' }, { label: 'Reject' }]);
  }

  sendButton.addEventListener('click', () => {
    handleSubmittedPrompt(inputBox.textContent);
  });
  inputBox.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      handleSubmittedPrompt(inputBox.textContent);
    }
  });

  addMessage({
    id: 'msg-1',
    role: 'user',
    html: '<p>サーバーのステータスを確認して</p>',
  });
  addMessage({
    id: 'msg-2',
    role: 'assistant',
    html:
      '<p>現在の構成を確認しました。以下のテストコマンドの実行承認をお待ちしています。</p>' +
      '<pre><code>const status = "ready";\nconsole.log("Tailscale bridge:", status);</code></pre>',
  });
  setActions([
    { label: 'Approve' },
    { label: 'Reject' },
    { label: 'Stop', testId: 'input-cancel-button' },
  ]);
  bindOwner(rootBody);

  class MockMutationObserver {
    constructor(callback) {
      this.callback = callback;
      observers.push(this);
    }
    observe() {}
    disconnect() {
      const idx = observers.indexOf(this);
      if (idx !== -1) observers.splice(idx, 1);
    }
  }

  const sandboxWindow = {
    location: {
      href: 'http://127.0.0.1:60306/c/mock-conv?extensionView=true&hostVariant=antigravity-ide&workspaceUri=file%3A%2F%2F%2FC%3A%2Fxampp%2Fhtdocs%2Fantigravityanroid',
      pathname: '/c/mock-conv',
      search: '?extensionView=true&hostVariant=antigravity-ide&workspaceUri=file%3A%2F%2F%2FC%3A%2Fxampp%2Fhtdocs%2Fantigravityanroid',
    },
    document: mockDocument,
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }),
    getSelection: () => ({ removeAllRanges: () => {}, addRange: () => {} }),
    CSS: { escape: (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, '\\$&') },
    MutationObserver: MockMutationObserver,
    URLSearchParams,
    MouseEvent: class {
      constructor(type, init = {}) {
        this.type = type;
        Object.assign(this, init);
      }
    },
    KeyboardEvent: class {
      constructor(type, init = {}) {
        this.type = type;
        Object.assign(this, init);
      }
    },
    InputEvent: class {
      constructor(type, init = {}) {
        this.type = type;
        Object.assign(this, init);
      }
    },
    Event: class {
      constructor(type, init = {}) {
        this.type = type;
        Object.assign(this, init);
      }
    },
    HTMLTextAreaElement: function HTMLTextAreaElement() {},
    HTMLInputElement: function HTMLInputElement() {},
  };
  sandboxWindow.window = sandboxWindow;
  const vmContext = vm.createContext(sandboxWindow);

  // Empty workbench page context to verify CdpClient picks the chat iframe instead
  const emptyWindow = {
    location: { href: 'vscode-file://vscode-app/workbench.html' },
    document: {
      title: 'Mock Workbench',
      body: new MockNode('body'),
      querySelectorAll: () => [],
      querySelector: () => null,
    },
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }),
    CSS: { escape: (s) => String(s) },
  };
  emptyWindow.window = emptyWindow;
  const emptyVmContext = vm.createContext(emptyWindow);

  let listenPort = port;
  const server = http.createServer((req, res) => {
    if (req.url === '/json' || req.url === '/json/list') {
      const payload = [
        {
          id: 'mock-workbench-page',
          type: 'page',
          title: 'antigravityanroid - Antigravity IDE',
          url: 'vscode-file://vscode-app/workbench.html',
          webSocketDebuggerUrl: `ws://${host}:${listenPort}/devtools/page/mock-workbench-page`,
        },
      ];
      if (chatIframeEnabled) {
        payload.push({
          id: 'mock-chat-iframe',
          type: 'iframe',
          title: 'http://127.0.0.1:60306/c/mock-conv?extensionView=true&hostVariant=antigravity-ide',
          url: 'http://127.0.0.1:60306/c/mock-conv?extensionView=true&hostVariant=antigravity-ide',
          webSocketDebuggerUrl: `ws://${host}:${listenPort}/devtools/page/mock-chat-iframe`,
        });
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(payload));
      return;
    }
    res.writeHead(404);
    res.end('Not Found');
  });

  const wss = new WebSocketServer({ server });
  wss.on('connection', (ws, req) => {
    const isChatTarget = String(req.url || '').includes('mock-chat-iframe');
    const targetVm = isChatTarget ? vmContext : emptyVmContext;

    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      const reply = (result) => {
        ws.send(JSON.stringify({ id: msg.id, result }));
      };
      const replyError = (message) => {
        ws.send(JSON.stringify({ id: msg.id, error: { message } }));
      };

      if (msg.method === 'Runtime.enable') {
        ws.send(
          JSON.stringify({
            method: 'Runtime.executionContextCreated',
            params: {
              context: {
                id: 1,
                origin: isChatTarget ? 'http://127.0.0.1:60306' : 'vscode-file://vscode-app',
                name: isChatTarget ? 'chat-iframe' : 'workbench',
              },
            },
          })
        );
        reply({});
        return;
      }

      if (msg.method === 'Runtime.evaluate') {
        try {
          const val = vm.runInContext(msg.params.expression, targetVm);
          reply({ result: { type: typeof val, value: val } });
        } catch (err) {
          reply({
            result: { type: 'undefined' },
            exceptionDetails: { text: err.message, exception: { description: err.stack } },
          });
        }
        return;
      }

      if (msg.method === 'Input.insertText') {
        if (isChatTarget && mockDocument.activeElement === inputBox) {
          inputBox.textContent = String(msg.params?.text || '');
        }
        reply({});
        return;
      }

      if (msg.method === 'Input.dispatchKeyEvent') {
        if (isChatTarget && msg.params?.type === 'rawKeyDown') {
          if (msg.params?.key === 'Enter' && mockDocument.activeElement === inputBox && inputBox.textContent.trim()) {
            handleSubmittedPrompt(inputBox.textContent);
          } else if (msg.params?.key === 'Escape') {
            closeMenu();
          }
        }
        reply({});
        return;
      }

      replyError(`Unsupported mock CDP method: ${msg.method}`);
    });
  });

  return {
    async start() {
      await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, host, () => {
          server.removeListener('error', reject);
          const addr = server.address();
          listenPort = addr.port;
          resolve(listenPort);
        });
      });
      return listenPort;
    },
    async stop() {
      for (const client of wss.clients) {
        try {
          client.terminate();
        } catch {}
      }
      await new Promise((resolve) => wss.close(resolve));
      if (server.listening) {
        await new Promise((resolve) => server.close(resolve));
      }
    },
    getPort: () => listenPort,
    getReceivedMessages: () => [...receivedMessages],
    getClickedActions: () => [...clickedActions],
    addMessage,
    setActions,
    setGenerating: (active) => {
      if (active) {
        sendButton.disabled = true;
        sendButton.setAttribute('aria-disabled', 'true');
        setActions([{ label: 'Stop', testId: 'input-cancel-button' }]);
      } else {
        sendButton.disabled = false;
        sendButton.removeAttribute('aria-disabled');
        setActions([]);
      }
    },
    getMutationCount: () => mutationCounter,
    getNewConversationCount: () => newConvCount,
    enableChatIframe: () => {
      chatIframeEnabled = true;
    },
  };
}

const __filename = fileURLToPath(import.meta.url);
const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isMain) {
  const cliPort = Number(process.argv[2] || process.env.MOCK_CDP_PORT || 19000);
  const mock = createMockCdpServer({ port: cliPort });
  const actualPort = await mock.start();
  console.log(`[MockCDP] Listening on http://127.0.0.1:${actualPort}/json`);

  const shutdown = async () => {
    await mock.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
