/**
 * Antigravity IDE DOM selectors & browser-side script builders.
 *
 * When Antigravity IDE updates its UI DOM structure, update `SELECTORS` below.
 * Run `npm run inspect-dom` while the IDE is running with `--remote-debugging-port=9000`
 * to inspect live container IDs, input editors, and visible buttons.
 */

export const SELECTORS = {
  chatContainers: [
    '[data-testid="conversation-view"]',
    '[data-testid="autoscroll-viewport"]',
    '#cascade',
    '#conversation',
    '[data-testid="chat-messages"]',
    '[data-testid="conversation"]',
    '.interactive-list',
    '.chat-list-container',
    '[role="log"]',
    '[class*="cascade"]',
    '[class*="conversation"]',
  ],
  scrollViewports: ['[data-testid="autoscroll-viewport"]'],
  messageItems: [
    '[data-testid="user-message"]',
    '[data-testid="agent-response"]',
    '[data-testid="chat-message"]',
    '[data-message-id]',
    '.interactive-item-container',
    '[class*="message-item"]',
    '[class*="turn-container"]',
    'article',
  ],
  userMessageSelectors: ['[data-testid="user-message"]'],
  assistantMessageSelectors: ['[data-testid="agent-response"]'],
  userContentSelectors: ['[data-testid="user-message-content"]'],
  messageStripSelectors: [
    '[data-testid="user-message-actions"]',
    '[data-testid="cascade-system-message-toolbar"]',
    '[data-testid="revert-button"]',
    '[data-testid="worked-for-collapsible"]',
    '[data-testid="step-plan-chip"]',
    'textarea',
    '[contenteditable="true"]',
  ],
  userRoleHints: ['user', 'human', 'request', 'prompt'],
  assistantRoleHints: ['assistant', 'agent', 'ai', 'model', 'response'],
  inputEditors: [
    '[data-testid="agent-input-box"] [contenteditable="true"]',
    '[aria-label="Message input"][contenteditable="true"]',
    '[aria-label="Message input"]',
    '#cascade [contenteditable="true"]',
    '#conversation [contenteditable="true"]',
    '[data-testid="chat-input"] [contenteditable="true"]',
    '[data-testid="chat-input"]',
    'div[contenteditable="true"][role="textbox"]',
    'div[contenteditable="true"]',
    'textarea[aria-label*="chat" i]',
    'textarea[aria-label*="message" i]',
    'textarea[placeholder*="ask" i]',
    'textarea[placeholder*="message" i]',
    'textarea',
  ],
  sendButtons: [
    'button[data-testid="input-send-button"]',
    'button[data-testid="send-button"]',
    '[data-testid="agent-input-box"] button[aria-label*="Send" i]',
    'button[aria-label*="Send" i]',
    'button[aria-label*="送信"]',
    'button[title*="Send" i]',
    'button[title*="送信"]',
    'button[type="submit"]',
  ],
  stopButtons: ['button[data-testid="input-cancel-button"]', '[data-testid="input-cancel-button"]'],
  conversationRows: ['[data-testid="conversation-row-sidebar"]'],
  newConversationButtons: [
    '[data-testid="extension-new-conversation"]',
    '[data-testid="new-conversation-button"]',
  ],
  modelSelectorTrigger: [
    '[data-testid="model-selector-trigger"]',
    'button[aria-label*="Select model" i]',
  ],
  modelMenuContainers: [
    '[role="menu"]',
    '[role="listbox"]',
    '[data-radix-popper-content-wrapper]',
  ],
  modelMenuExcludeTestIds: [
    'model-selector-view-usage',
    'model-selector-plan-footer',
  ],
  modelMenuItems: [
    '[role="menuitem"]',
    '[role="menuitemradio"]',
    '[role="menuitemcheckbox"]',
    '[role="option"]',
    '[role="switch"]',
    'button',
  ],
  actionPatterns: {
    approve: [
      'approve',
      'accept',
      'allow',
      'run',
      'proceed',
      'confirm',
      'apply',
      'accept all',
      'allow once',
      'allow always',
      '承認',
      '許可',
      '実行',
      '適用',
    ],
    reject: [
      'reject',
      'deny',
      'decline',
      'cancel',
      'dismiss',
      'skip',
      'reject all',
      '拒否',
      'キャンセル',
      '却下',
    ],
    stop: ['stop', 'abort', 'interrupt', 'stop generating', '停止', '中断'],
  },
  excludeSelectors: [
    '.titlebar',
    '.activitybar',
    '.statusbar',
    '[role="menubar"]',
    '[data-testid="conversation-list-sidebar"]',
    '[role="navigation"]',
    '[data-testid="pane-titlebar-toolbar"]',
  ],
  actionExcludeContainers: [
    '[data-testid="agent-input-box"]',
    '[data-testid="user-message-actions"]',
    '[data-testid="cascade-system-message-toolbar"]',
    '[data-testid="model-selector-trigger"]',
  ],
  generatingIndicators: ['[aria-busy="true"]'],
  usageTriggers: [
    '[data-testid="model-selector-view-usage"]',
    'button[aria-label*="View Usage" i]',
    '[role="menuitem"][data-testid*="usage" i]',
  ],
  usageContainers: [
    '[role="dialog"]',
    '[role="alertdialog"]',
    '[data-testid*="usage" i]',
    '[data-testid*="quota" i]',
    '[aria-label*="Usage" i]',
    '[aria-label*="Quota" i]',
    '[data-radix-popper-content-wrapper]',
  ],
  usageCloseButtons: [
    '[role="dialog"] button[aria-label*="Close" i]',
    '[role="dialog"] button[data-testid*="close" i]',
    '[role="dialog"] button[title*="Close" i]',
    '[role="dialog"] button[aria-label*="閉じる"]',
    'button[aria-label="Close"]',
  ],
};

function serializeSelectors() {
  return JSON.stringify(SELECTORS);
}

/**
 * Shared DOM helpers embedded inside CDP evaluated expressions.
 */
function buildSharedHelpersSource() {
  return `
    const CFG = ${serializeSelectors()};
    const isVisible = (el) => {
      if (!el || el.nodeType !== 1) return false;
      if (el.closest('[hidden], [aria-hidden="true"]')) return false;
      const style = window.getComputedStyle(el);
      if (!style || style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };
    const isExcluded = (el) => {
      if (!el || el.nodeType !== 1) return false;
      return CFG.excludeSelectors.some((sel) => {
        try { return Boolean(el.closest(sel)); } catch { return false; }
      });
    };
    const matchesAny = (el, selectors) => {
      if (!el || el.nodeType !== 1 || !Array.isArray(selectors)) return false;
      return selectors.some((sel) => {
        try { return el.matches(sel); } catch { return false; }
      });
    };
    const findFirstVisible = (selectors, root = document) => {
      for (const sel of selectors) {
        try {
          const list = root.querySelectorAll(sel);
          for (const el of list) {
            if (!isExcluded(el) && isVisible(el)) {
              return { el, selector: sel };
            }
          }
        } catch {}
      }
      return null;
    };
    const findChatContainer = () => {
      let best = null;
      for (const sel of CFG.chatContainers) {
        try {
          const list = document.querySelectorAll(sel);
          for (const el of list) {
            if (isExcluded(el) || !isVisible(el)) continue;
            const textLen = (el.innerText || '').trim().length;
            let base = 200;
            if (sel.includes('conversation-view') || sel.includes('autoscroll-viewport')) base = 1500;
            else if (sel.startsWith('#')) base = 1000;
            const score = base + Math.min(textLen, 500);
            if (!best || score > best.score) {
              best = { el, selector: sel, score };
            }
          }
        } catch {}
      }
      return best;
    };
    const findInputEditor = (containerEl) => {
      if (containerEl) {
        const scoped = findFirstVisible(CFG.inputEditors, containerEl);
        if (scoped) return scoped;
      }
      return findFirstVisible(CFG.inputEditors, document);
    };
    const isSendButton = (btn) => matchesAny(btn, CFG.sendButtons);
    const isStopButton = (btn) => matchesAny(btn, CFG.stopButtons);
    const classifyAction = (label) => {
      const normalized = String(label || '').trim().toLowerCase();
      if (!normalized) return null;
      for (const category of ['stop', 'approve', 'reject']) {
        const words = CFG.actionPatterns[category] || [];
        for (const w of words) {
          const lw = w.toLowerCase();
          if (normalized === lw || normalized.startsWith(lw + ' ') || normalized.includes(lw)) {
            return category;
          }
        }
      }
      return null;
    };
  `;
}

/**
 * Probe whether an execution context hosts the Antigravity chat DOM.
 */
export function buildProbeScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    const container = findChatContainer();
    const input = findInputEditor(container ? container.el : null);
    let score = 0;
    if (container) score += container.score;
    if (input) score += 400;
    return {
      score,
      hasContainer: Boolean(container),
      containerSelector: container ? container.selector : null,
      hasInput: Boolean(input),
      inputSelector: input ? input.selector : null,
      url: location.href,
      title: document.title,
    };
  })()`;
}

/**
 * Install a MutationObserver on the chat container (or body) to bump a version counter.
 */
export function buildInstallObserverScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    if (typeof window.__agBridgeVersion !== 'number') {
      window.__agBridgeVersion = 1;
    }
    const container = findChatContainer();
    const target = (container && container.el) || document.body;
    if (!target) return { installed: false };
    if (window.__agBridgeObserver && window.__agBridgeObserverTarget === target) {
      return { installed: true, reused: true, version: window.__agBridgeVersion };
    }
    if (window.__agBridgeObserver) {
      try { window.__agBridgeObserver.disconnect(); } catch {}
    }
    const observer = new MutationObserver(() => {
      window.__agBridgeVersion = (window.__agBridgeVersion || 0) + 1;
    });
    observer.observe(target, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['disabled', 'aria-disabled', 'class', 'hidden', 'style', 'aria-expanded'],
    });
    window.__agBridgeObserver = observer;
    window.__agBridgeObserverTarget = target;
    window.__agBridgeVersion = (window.__agBridgeVersion || 0) + 1;
    return { installed: true, reused: false, version: window.__agBridgeVersion };
  })()`;
}

/**
 * Extract current chat messages, snapshot HTML, current model, and actionable buttons.
 * @param {number} [lastVersion=-1]
 */
export function buildExtractStateScript(lastVersion = -1) {
  return `(() => {
    ${buildSharedHelpersSource()}
    const currentVersion = typeof window.__agBridgeVersion === 'number' ? window.__agBridgeVersion : 0;
    const expectedLast = ${Number.isFinite(lastVersion) ? lastVersion : -1};
    const container = findChatContainer();
    const input = findInputEditor(container ? container.el : null);
    const scopeRoot = container ? container.el : document.body;

    // Extract current model from trigger button
    const modelTrigger = findFirstVisible(CFG.modelSelectorTrigger, document);
    const currentModel = modelTrigger
      ? (modelTrigger.el.innerText || modelTrigger.el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim() || null
      : null;

    // Collect actionable buttons via scoped container + leaf-node isolation
    const actions = [];
    const seenButtons = new Set();
    let actionCounter = 0;

    // 1. Check stop/cancel button explicitly first
    const stopFound = findFirstVisible(CFG.stopButtons, scopeRoot || document);
    if (stopFound && !stopFound.el.disabled && stopFound.el.getAttribute('aria-disabled') !== 'true') {
      actionCounter += 1;
      const actionId = 'ag-act-' + actionCounter;
      stopFound.el.setAttribute('data-ag-action-id', actionId);
      seenButtons.add(stopFound.el);
      actions.push({ id: actionId, label: 'Stop', category: 'stop' });
    }

    // 2. Scan other buttons inside chat scope (excluding input composer & toolbars)
    const buttonCandidates = scopeRoot
      ? Array.from(scopeRoot.querySelectorAll('button, [role="button"]'))
      : [];
    for (const btn of buttonCandidates) {
      if (seenButtons.has(btn)) continue;
      if (isExcluded(btn) || !isVisible(btn)) continue;
      if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') continue;
      if (isSendButton(btn) || isStopButton(btn)) continue;
      if (matchesAny(btn, CFG.modelSelectorTrigger)) continue;

      const inExcludedActionArea = CFG.actionExcludeContainers.some((sel) => {
        try { return Boolean(btn.closest(sel)); } catch { return false; }
      });
      if (inExcludedActionArea) continue;

      // Leaf-node isolation: skip wrappers that contain nested buttons
      const nestedInteractive = btn.querySelector('button, [role="button"]');
      if (nestedInteractive && nestedInteractive !== btn) continue;

      const label = (btn.innerText || btn.getAttribute('aria-label') || btn.getAttribute('title') || '')
        .replace(/\\s+/g, ' ')
        .trim();
      if (!label || label.length > 60) continue;
      const category = classifyAction(label);
      if (!category) continue;

      actionCounter += 1;
      const actionId = 'ag-act-' + actionCounter;
      btn.setAttribute('data-ag-action-id', actionId);
      seenButtons.add(btn);
      actions.push({ id: actionId, label, category });
    }

    const actionSig = actions.map((a) => a.category + ':' + a.label).join('|');
    if (
      expectedLast >= 0 &&
      currentVersion > 0 &&
      expectedLast === currentVersion &&
      window.__agBridgeLastActionSig === actionSig &&
      window.__agBridgeLastModel === currentModel
    ) {
      return { unchanged: true, version: currentVersion };
    }
    window.__agBridgeLastActionSig = actionSig;
    window.__agBridgeLastModel = currentModel;

    // Extract current workspace path from iframe URL query (?workspaceUri=file%3A%2F%2F%2F...)
    let currentWorkspace = null;
    try {
      const wsParam = new URLSearchParams(location.search).get('workspaceUri');
      if (wsParam) {
        const decoded = decodeURIComponent(wsParam).replace(/^file:\\/\\/\\//i, '').replace(/^file:\\/\\//i, '');
        currentWorkspace = decoded.replace(/\\//g, '\\\\');
      }
    } catch {}

    // Detect generating state strictly
    const activeSendBtn = findFirstVisible(CFG.sendButtons, document);
    const sendReady = Boolean(
      activeSendBtn && !activeSendBtn.el.disabled && activeSendBtn.el.getAttribute('aria-disabled') !== 'true'
    );
    const agentResponses = Array.from(document.querySelectorAll('[data-testid="agent-response"]'));
    const lastResponse = agentResponses.length > 0 ? agentResponses[agentResponses.length - 1] : null;
    const lastResponseDone = Boolean(lastResponse && lastResponse.querySelector('[data-testid="agent-status-done"]'));

    let isGenerating = actions.some((a) => a.category === 'stop');
    if (sendReady) {
      isGenerating = false;
    } else if (!isGenerating && !lastResponseDone && scopeRoot) {
      for (const sel of CFG.generatingIndicators) {
        try {
          const ind = scopeRoot.querySelector(sel);
          if (ind && !isExcluded(ind) && isVisible(ind)) {
            isGenerating = true;
            break;
          }
        } catch {}
      }
    }

    // Extract structured messages in DOM chronological order
    const messages = [];
    if (container && container.el) {
      const viewport = findFirstVisible(CFG.scrollViewports, container.el);
      const listRoot = viewport ? viewport.el : container.el;
      let itemNodes = [];
      try {
        const combined = CFG.messageItems.join(', ');
        itemNodes = Array.from(listRoot.querySelectorAll(combined)).filter(
          (n) => !isExcluded(n) && isVisible(n)
        );
      } catch {}

      // Filter nested matches to keep top-level message items
      itemNodes = itemNodes.filter(
        (node) => !itemNodes.some((other) => other !== node && other.contains(node))
      );

      for (let i = 0; i < itemNodes.length; i++) {
        const node = itemNodes[i];
        if (input && (node === input.el || node.contains(input.el))) continue;

        const isUserNode = matchesAny(node, CFG.userMessageSelectors);
        const isAssistantNode = matchesAny(node, CFG.assistantMessageSelectors);

        let targetForClone = node;
        if (isUserNode) {
          const userContent = findFirstVisible(CFG.userContentSelectors, node);
          if (userContent) targetForClone = userContent.el;
        }

        const clone = targetForClone.cloneNode(true);
        for (const stripSel of CFG.messageStripSelectors) {
          try {
            clone.querySelectorAll(stripSel).forEach((n) => n.remove());
          } catch {}
        }

        // Preserve inline pill buttons (such as file names) as <code> while stripping empty icon buttons
        clone.querySelectorAll('button, [role="button"]').forEach((btn) => {
          const btnText = (btn.innerText || btn.textContent || '').replace(/\\s+/g, ' ').trim();
          if (btnText && btnText.length <= 80 && typeof document.createElement === 'function') {
            const codeEl = document.createElement('code');
            codeEl.textContent = btnText;
            btn.replaceWith(codeEl);
          } else {
            btn.remove();
          }
        });

        const text = (clone.innerText || clone.textContent || '').trim();
        if (!text && !clone.querySelector('pre, code, img')) continue;

        let role = 'assistant';
        if (isUserNode) {
          role = 'user';
        } else if (isAssistantNode) {
          role = 'assistant';
        } else {
          const hintAttrs = [
            node.getAttribute('data-role') || '',
            node.getAttribute('data-author') || '',
            node.getAttribute('data-message-author-role') || '',
            node.getAttribute('aria-label') || '',
            node.className && typeof node.className === 'string' ? node.className : '',
          ]
            .join(' ')
            .toLowerCase();
          if (CFG.userRoleHints.some((h) => hintAttrs.includes(h))) {
            role = 'user';
          }
        }

        const msgId = node.getAttribute('data-message-id') || node.id || ('msg-' + (i + 1));
        messages.push({
          id: msgId,
          role,
          html: clone.innerHTML,
          text,
        });
      }
    }

    // Fallback snapshot HTML of the conversation viewport/container
    let snapshotHtml = '';
    if (container && container.el) {
      const viewport = findFirstVisible(CFG.scrollViewports, container.el);
      const snapSource = viewport ? viewport.el : container.el;
      const snap = snapSource.cloneNode(true);
      snap.querySelectorAll('script, style, textarea, [contenteditable="true"], [data-testid="agent-input-box"]').forEach((n) => n.remove());
      snapshotHtml = snap.innerHTML;
    }

    return {
      unchanged: false,
      version: currentVersion,
      hasContainer: Boolean(container),
      containerSelector: container ? container.selector : null,
      hasInput: Boolean(input),
      inputSelector: input ? input.selector : null,
      currentModel,
      currentWorkspace,
      isGenerating,
      actions,
      messages,
      snapshotHtml,
      updatedAt: new Date().toISOString(),
    };
  })()`;
}

/**
 * Focus and clear the IDE chat input box before inserting text.
 */
export function buildPrepareInputScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    const container = findChatContainer();
    const found = findInputEditor(container ? container.el : null);
    if (!found) {
      return { ok: false, error: 'Chat input editor not found.' };
    }
    const el = found.el;
    try { el.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch {}
    el.focus();
    const isContentEditable = el.isContentEditable || el.getAttribute('contenteditable') === 'true';
    if (isContentEditable) {
      el.textContent = '';
      try {
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
      } catch {}
    } else {
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) {
        setter.call(el, '');
      } else {
        el.value = '';
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return {
      ok: true,
      selector: found.selector,
      kind: isContentEditable ? 'contenteditable' : el.tagName.toLowerCase(),
    };
  })()`;
}

/**
 * Read back current text inside the chat input box (used to verify CDP Input.insertText).
 */
export function buildReadInputTextScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    const container = findChatContainer();
    const found = findInputEditor(container ? container.el : null);
    if (!found) return '';
    const el = found.el;
    if (el.isContentEditable || el.getAttribute('contenteditable') === 'true') {
      return (el.innerText || el.textContent || '').trim();
    }
    return String(el.value || '').trim();
  })()`;
}

/**
 * Fallback DOM text injection if CDP Input.insertText did not populate the editor.
 * @param {string} text
 */
export function buildFallbackInsertTextScript(text) {
  const encoded = JSON.stringify(String(text));
  return `(() => {
    ${buildSharedHelpersSource()}
    const container = findChatContainer();
    const found = findInputEditor(container ? container.el : null);
    if (!found) return { ok: false, error: 'Chat input editor not found.' };
    const el = found.el;
    const textValue = ${encoded};
    el.focus();
    const isContentEditable = el.isContentEditable || el.getAttribute('contenteditable') === 'true';
    if (isContentEditable) {
      let inserted = false;
      try {
        inserted = document.execCommand('insertText', false, textValue);
      } catch {}
      if (!inserted || !(el.textContent || '').includes(textValue)) {
        el.textContent = textValue;
      }
      el.dispatchEvent(new InputEvent('input', { bubbles: true, data: textValue, inputType: 'insertText' }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) {
        setter.call(el, textValue);
      } else {
        el.value = textValue;
      }
      el.dispatchEvent(new InputEvent('input', { bubbles: true, data: textValue, inputType: 'insertText' }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return { ok: true };
  })()`;
}

/**
 * Trigger send button click or return enter method for CDP key dispatch.
 */
export function buildSubmitScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    const container = findChatContainer();
    const root = container ? container.el : document;
    let sendBtn = findFirstVisible(CFG.sendButtons, root);
    if (!sendBtn && root !== document) {
      sendBtn = findFirstVisible(CFG.sendButtons, document);
    }
    if (sendBtn && !sendBtn.el.disabled && sendBtn.el.getAttribute('aria-disabled') !== 'true') {
      sendBtn.el.click();
      return { ok: true, method: 'button', selector: sendBtn.selector };
    }
    const input = findInputEditor(container ? container.el : null);
    if (input) {
      input.el.focus();
      return { ok: true, method: 'enter' };
    }
    return { ok: false, error: 'Neither send button nor chat input found.' };
  })()`;
}

/**
 * Dispatch DOM Enter key fallback if CDP pressEnter left text in input.
 */
export function buildDomEnterFallbackScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    const container = findChatContainer();
    const input = findInputEditor(container ? container.el : null);
    if (!input) return { ok: false };
    const el = input.el;
    el.focus();
    const opts = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
    el.dispatchEvent(new KeyboardEvent('keydown', opts));
    el.dispatchEvent(new KeyboardEvent('keypress', opts));
    el.dispatchEvent(new KeyboardEvent('keyup', opts));
    const form = el.closest('form');
    if (form) {
      if (typeof form.requestSubmit === 'function') form.requestSubmit();
      else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    }
    return { ok: true };
  })()`;
}

/**
 * Click a visible action button identified by data-ag-action-id or fallback label.
 * @param {string} actionId
 * @param {string} [label]
 */
export function buildClickActionScript(actionId, label = '') {
  const encodedId = JSON.stringify(String(actionId || ''));
  const encodedLabel = JSON.stringify(String(label || ''));
  return `(() => {
    ${buildSharedHelpersSource()}
    const targetId = ${encodedId};
    const targetLabel = ${encodedLabel}.trim().toLowerCase();
    let btn = targetId ? document.querySelector('[data-ag-action-id="' + CSS.escape(targetId) + '"]') : null;

    if ((!btn || !isVisible(btn)) && targetLabel) {
      const container = findChatContainer();
      const root = container ? container.el : document.body;
      const candidates = root ? Array.from(root.querySelectorAll('button, [role="button"]')) : [];
      const matching = candidates.filter((el) => {
        if (isExcluded(el) || !isVisible(el)) return false;
        if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
        const text = (el.innerText || el.getAttribute('aria-label') || el.getAttribute('title') || '')
          .replace(/\\s+/g, ' ')
          .trim()
          .toLowerCase();
        return text === targetLabel;
      });
      if (matching.length > 0) {
        btn = matching[matching.length - 1];
      }
    }

    if (!btn || !isVisible(btn)) {
      return { ok: false, error: 'Target action button is no longer visible.' };
    }
    try { btn.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch {}
    for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click']) {
      btn.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
    }
    const clickedLabel = (btn.innerText || btn.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim();
    return { ok: true, clickedLabel };
  })()`;
}

/**
 * Open the AI model / Orchestrator selector menu if not already open.
 */
export function buildOpenModelMenuScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    const trigger = findFirstVisible(CFG.modelSelectorTrigger, document);
    if (!trigger) {
      return { ok: false, error: 'Model selector trigger not found.' };
    }
    const el = trigger.el;
    const currentModel = (el.innerText || el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim() || null;
    if (el.getAttribute('aria-expanded') === 'true') {
      return { ok: true, alreadyOpen: true, currentModel };
    }
    for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click']) {
      el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
    }
    return { ok: true, alreadyOpen: false, currentModel };
  })()`;
}

/**
 * Read available models and toggles from the currently open model selector menu.
 */
export function buildReadModelMenuScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    const trigger = findFirstVisible(CFG.modelSelectorTrigger, document);
    const currentModel = trigger
      ? (trigger.el.innerText || trigger.el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim() || null
      : null;

    let menuRoots = [];
    for (const sel of CFG.modelMenuContainers) {
      try {
        const found = Array.from(document.querySelectorAll(sel)).filter((n) => !isExcluded(n) && isVisible(n));
        for (const el of found) {
          if (el.querySelector('[role="navigation"]')) continue;
          if (!menuRoots.includes(el)) menuRoots.push(el);
        }
      } catch {}
    }

    // Use the primary (first) menu root for top-level models
    const primaryRoot = menuRoots[0] || null;
    const candidateItems = [];
    const seen = new Set();

    if (primaryRoot) {
      const itemQuery = CFG.modelMenuItems.join(', ');
      let nodes = [];
      try {
        nodes = Array.from(primaryRoot.querySelectorAll(itemQuery));
      } catch {}
      for (const item of nodes) {
        if (seen.has(item) || !isVisible(item)) continue;
        if (matchesAny(item, CFG.modelSelectorTrigger)) continue;
        const testId = item.getAttribute('data-testid') || '';
        if (CFG.modelMenuExcludeTestIds.includes(testId)) continue;
        if (item.getAttribute('role') === 'menuitemradio') continue;
        const nested = item.querySelector('[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"], [role="switch"], button');
        if (nested && nested !== item) continue;
        seen.add(item);
        candidateItems.push(item);
      }
    }

    const items = [];
    let idx = 0;
    const currentLower = (currentModel || '').toLowerCase();
    const effortWords = ['extra high', 'high', 'medium', 'low'];

    for (const item of candidateItems) {
      const rawText = (item.innerText || item.getAttribute('aria-label') || '').trim();
      if (!rawText) continue;
      const lines = rawText
        .split(/\\n+/)
        .map((l) => l.trim())
        .filter((l) => l && l.toLowerCase() !== 'new');
      if (lines.length === 0) continue;

      const testId = item.getAttribute('data-testid') || '';
      const role = item.getAttribute('role') || '';
      const isOrchestrator = testId === 'model-selector-orchestrator';
      const hasSubmenu =
        testId === 'model-selector-effort-group-row' ||
        (isOrchestrator && item.getAttribute('aria-haspopup') === 'menu');

      let label = (lines[0] || rawText).replace(/\\s+/g, ' ').trim();
      let currentEffort = '';
      let description = '';

      if (hasSubmenu) {
        const effortLine = lines.slice(1).find((l) => effortWords.includes(l.toLowerCase()));
        if (effortLine) {
          currentEffort = effortLine;
          description = '現在: ' + effortLine;
        }
      } else if (isOrchestrator) {
        if (lines.length > 1) {
          description = lines.slice(1).join(' · ');
        }
      } else if (lines.length > 1) {
        description = lines.slice(1).join(' · ');
      }

      const isToggle =
        role === 'switch' ||
        role === 'menuitemcheckbox';
      const ariaChecked = item.getAttribute('aria-checked');
      const ariaSelected = item.getAttribute('aria-selected');
      const dataState = item.getAttribute('data-state');
      const hasCheckIcon = Boolean(
        item.querySelector('[data-testid*="check" i], svg.lucide-check, [class*="check" i]')
      );

      let selected =
        ariaChecked === 'true' ||
        ariaSelected === 'true' ||
        dataState === 'checked' ||
        dataState === 'on' ||
        (!hasSubmenu && hasCheckIcon);

      if (!selected && currentLower) {
        if (isOrchestrator && currentLower.startsWith('orchestrator')) {
          selected = true;
        } else if (hasSubmenu && !currentLower.startsWith('orchestrator') && currentLower.startsWith(label.toLowerCase())) {
          selected = true;
        }
      }

      const disabled = Boolean(item.disabled || item.getAttribute('aria-disabled') === 'true');

      idx += 1;
      item.setAttribute('data-ag-model-idx', String(idx));
      items.push({
        index: idx,
        label,
        description,
        currentEffort,
        hasSubmenu,
        kind: isToggle
          ? 'toggle'
          : isOrchestrator && hasSubmenu
            ? 'orchestrator-group'
            : hasSubmenu
              ? 'effort-group'
              : 'option',
        selected,
        disabled,
      });
    }

    return {
      ok: true,
      currentModel,
      menuOpen: menuRoots.length > 0 || (trigger ? trigger.el.getAttribute('aria-expanded') === 'true' : false),
      items,
    };
  })()`;
}

/**
 * Hover and focus a menuitem at a given menu level index (0 = root, 1 = 1st submenu, ...).
 * @param {number} menuLevelIndex
 * @param {string} label
 */
export function buildHoverMenuItemInLevelScript(menuLevelIndex, label) {
  const lvl = Number(menuLevelIndex) || 0;
  const encodedLabel = JSON.stringify(String(label || '').trim().toLowerCase());
  return `(() => {
    ${buildSharedHelpersSource()}
    const menus = Array.from(document.querySelectorAll('[role="menu"]')).filter((m) => !isExcluded(m) && isVisible(m));
    const menuRoot = menus[${lvl}] || menus[menus.length - 1];
    if (!menuRoot) {
      return { ok: false, error: 'Menu level ${lvl} not found.' };
    }
    const wanted = ${encodedLabel};
    const items = Array.from(menuRoot.querySelectorAll('[role="menuitem"], [role="menuitemradio"], button')).filter((el) => isVisible(el));
    const target = items.find((el) => {
      const dataLabel = (el.getAttribute('data-model-label') || '').trim().toLowerCase();
      if (dataLabel && dataLabel === wanted) return true;
      const lines = (el.innerText || el.getAttribute('aria-label') || '')
        .trim()
        .split(/\\n+/)
        .map((l) => l.trim())
        .filter((l) => l && l.toLowerCase() !== 'new');
      const firstLine = (lines[0] || '').replace(/\\s+/g, ' ').trim().toLowerCase();
      return firstLine === wanted;
    });
    if (!target) {
      return { ok: false, error: 'Menu item "' + wanted + '" not found at level ${lvl}.' };
    }
    const rect = target.getBoundingClientRect();
    const x = Math.round(rect.left + Math.min(rect.width / 2, 40));
    const y = Math.round(rect.top + rect.height / 2);
    target.focus();
    for (const ev of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'mousemove']) {
      target.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, clientX: x, clientY: y }));
    }
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39, bubbles: true }));
    return { ok: true, x, y, text: (target.innerText || '').trim() };
  })()`;
}

/**
 * Read items (models or effort radios) from the latest open submenu when at least minMenuCount menus exist.
 * @param {number} minMenuCount
 */
export function buildReadSubmenuAtLevelScript(minMenuCount = 2) {
  const minCount = Math.max(2, Number(minMenuCount) || 2);
  return `(() => {
    ${buildSharedHelpersSource()}
    const menus = Array.from(document.querySelectorAll('[role="menu"]')).filter((m) => !isExcluded(m) && isVisible(m));
    if (menus.length < ${minCount}) {
      return { ready: false, menuCount: menus.length, kind: 'models', items: [] };
    }
    const subRoot = menus[menus.length - 1];
    const radios = Array.from(subRoot.querySelectorAll('[role="menuitemradio"]')).filter((n) => isVisible(n));
    if (radios.length > 0) {
      const items = radios
        .map((node, idx) => {
          const label = (node.innerText || node.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim();
          if (!label) return null;
          return {
            index: idx + 1,
            label,
            description: '',
            hasSubmenu: false,
            selected: node.getAttribute('aria-checked') === 'true' || node.getAttribute('aria-selected') === 'true',
            disabled: Boolean(node.disabled || node.getAttribute('aria-disabled') === 'true'),
          };
        })
        .filter(Boolean);
      return { ready: items.length > 0, menuCount: menus.length, kind: 'efforts', items };
    }

    const effortWords = ['extra high', 'high', 'medium', 'low'];
    const rows = Array.from(subRoot.querySelectorAll('[role="menuitem"], button')).filter((n) => isVisible(n));
    const items = rows
      .map((node, idx) => {
        const rawText = (node.innerText || node.getAttribute('aria-label') || '').trim();
        if (!rawText) return null;
        const lines = rawText
          .split(/\\n+/)
          .map((l) => l.trim())
          .filter((l) => l && l.toLowerCase() !== 'new');
        if (lines.length === 0) return null;
        const label = lines[0].replace(/\\s+/g, ' ').trim();
        const effortLine = lines.slice(1).find((l) => effortWords.includes(l.toLowerCase()));
        const description = effortLine
          ? '現在: ' + effortLine
          : lines.length > 1
            ? lines.slice(1).join(' · ')
            : '';
        const hasSubmenu = node.getAttribute('aria-haspopup') === 'menu';
        const hasCheckIcon = Boolean(
          node.querySelector('[data-testid*="check" i], svg.lucide-check, [class*="check" i]')
        );
        return {
          index: idx + 1,
          label,
          description,
          hasSubmenu,
          selected:
            node.getAttribute('aria-checked') === 'true' ||
            node.getAttribute('aria-selected') === 'true' ||
            (!hasSubmenu && hasCheckIcon),
          disabled: Boolean(node.disabled || node.getAttribute('aria-disabled') === 'true'),
        };
      })
      .filter(Boolean);

    return { ready: items.length > 0, menuCount: menus.length, kind: 'models', items };
  })()`;
}

/**
 * Click a menuitem or menuitemradio matching targetLabel inside the latest open submenu.
 * @param {string} targetLabel
 */
export function buildClickSubmenuItemScript(targetLabel) {
  const encoded = JSON.stringify(String(targetLabel || '').trim().toLowerCase());
  return `(() => {
    ${buildSharedHelpersSource()}
    const wanted = ${encoded};
    const menus = Array.from(document.querySelectorAll('[role="menu"]')).filter((m) => !isExcluded(m) && isVisible(m));
    const subRoot = menus[menus.length - 1];
    if (!subRoot) {
      return { ok: false, error: 'Target submenu is not open.' };
    }
    const candidates = Array.from(
      subRoot.querySelectorAll('[role="menuitemradio"], [role="menuitem"], [role="option"], button')
    ).filter((n) => isVisible(n));
    const target = candidates.find((n) => {
      const firstLine = (n.innerText || n.getAttribute('aria-label') || '')
        .trim()
        .split(/\\n+/)
        .map((l) => l.trim())
        .filter((l) => l && l.toLowerCase() !== 'new')[0] || '';
      return firstLine.replace(/\\s+/g, ' ').trim().toLowerCase() === wanted;
    });
    if (!target) {
      return { ok: false, error: 'Submenu option "' + wanted + '" not found.' };
    }
    if (target.disabled || target.getAttribute('aria-disabled') === 'true') {
      return { ok: false, error: 'Submenu option "' + wanted + '" is disabled.' };
    }
    for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click']) {
      target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
    }
    const clickedLabel = (target.innerText || target.getAttribute('aria-label') || '')
      .trim()
      .split(/\\n+/)[0]
      .replace(/\\s+/g, ' ')
      .trim();
    return { ok: true, clickedLabel };
  })()`;
}

/**
 * Hover and focus a model row to trigger its effort (Low/Medium/High/Extra High) submenu.
 * Returns coordinates so CDP can also dispatch a real Input.dispatchMouseEvent mouseMoved.
 * @param {number} index
 * @param {string} [label]
 */
export function buildFocusModelRowScript(index, label = '') {
  const idxNum = Number(index) || 0;
  const encodedLabel = JSON.stringify(String(label || '').trim().toLowerCase());
  return `(() => {
    ${buildSharedHelpersSource()}
    let target = Number.isInteger(${idxNum}) && ${idxNum} > 0
      ? document.querySelector('[data-ag-model-idx="' + ${idxNum} + '"]')
      : null;

    const wantedLabel = ${encodedLabel};
    if ((!target || !isVisible(target)) && wantedLabel) {
      const all = Array.from(document.querySelectorAll('[role="menuitem"], [data-testid="model-selector-effort-group-row"]'));
      target = all.find((el) => {
        if (!isVisible(el)) return false;
        const firstLine = (el.innerText || '').trim().split(/\\n+/)[0] || '';
        return firstLine.replace(/\\s+/g, ' ').trim().toLowerCase() === wantedLabel;
      }) || null;
    }

    if (!target || !isVisible(target)) {
      return { ok: false, error: 'Model row not found.' };
    }

    const rect = target.getBoundingClientRect();
    const x = Math.round(rect.left + Math.min(rect.width / 2, 40));
    const y = Math.round(rect.top + rect.height / 2);
    target.focus();
    for (const ev of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'mousemove']) {
      target.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, clientX: x, clientY: y }));
    }
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39, bubbles: true }));
    return { ok: true, x, y };
  })()`;
}

/**
 * Read effort options (Low / Medium / High / Extra High) from the open submenu.
 */
export function buildReadEffortSubmenuScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    const menus = Array.from(document.querySelectorAll('[role="menu"]')).filter((m) => !isExcluded(m) && isVisible(m));
    const subRoot = menus.length > 1 ? menus[menus.length - 1] : document;
    const radioNodes = Array.from(subRoot.querySelectorAll('[role="menuitemradio"]')).filter((n) => isVisible(n));
    const efforts = [];
    let idx = 0;
    for (const node of radioNodes) {
      const label = (node.innerText || node.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim();
      if (!label) continue;
      idx += 1;
      node.setAttribute('data-ag-effort-idx', String(idx));
      efforts.push({
        index: idx,
        label,
        selected: node.getAttribute('aria-checked') === 'true' || node.getAttribute('aria-selected') === 'true',
        disabled: Boolean(node.disabled || node.getAttribute('aria-disabled') === 'true'),
      });
    }
    return { ok: true, efforts };
  })()`;
}

/**
 * Click an effort option (Low / Medium / High / Extra High) in the open submenu.
 * @param {string} effortLabel
 */
export function buildClickEffortOptionScript(effortLabel) {
  const encoded = JSON.stringify(String(effortLabel || '').trim().toLowerCase());
  return `(() => {
    ${buildSharedHelpersSource()}
    const wanted = ${encoded};
    const menus = Array.from(document.querySelectorAll('[role="menu"]')).filter((m) => !isExcluded(m) && isVisible(m));
    const subRoot = menus.length > 1 ? menus[menus.length - 1] : document;
    const radios = Array.from(subRoot.querySelectorAll('[role="menuitemradio"]')).filter((n) => isVisible(n));
    const target = radios.find((n) => {
      const text = (n.innerText || n.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim().toLowerCase();
      return text === wanted;
    });
    if (!target) {
      return { ok: false, error: 'Effort option "' + wanted + '" not found.' };
    }
    for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click']) {
      target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
    }
    const clickedLabel = (target.innerText || '').replace(/\\s+/g, ' ').trim();
    return { ok: true, clickedLabel };
  })()`;
}

/**
 * Click a model option or toggle inside the open model menu.
 * @param {number} index
 * @param {string} [label]
 */
export function buildClickModelOptionScript(index, label = '') {
  const idxNum = Number(index) || 0;
  const encodedLabel = JSON.stringify(String(label || '').trim().toLowerCase());
  return `(() => {
    ${buildSharedHelpersSource()}
    let target = idxNumValid(${idxNum})
      ? document.querySelector('[data-ag-model-idx="' + ${idxNum} + '"]')
      : null;
    function idxNumValid(v) { return Number.isInteger(v) && v > 0; }

    const wantedLabel = ${encodedLabel};
    if ((!target || !isVisible(target)) && wantedLabel) {
      const all = Array.from(document.querySelectorAll('[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"], [role="switch"], button'));
      target = all.find((el) => {
        if (!isVisible(el) || matchesAny(el, CFG.modelSelectorTrigger)) return false;
        const firstLine = (el.innerText || el.getAttribute('aria-label') || '').trim().split(/\\n+/)[0] || '';
        return firstLine.replace(/\\s+/g, ' ').trim().toLowerCase() === wantedLabel;
      }) || null;
    }

    if (!target || !isVisible(target)) {
      return { ok: false, error: 'Selected model option is no longer visible.' };
    }
    if (target.disabled || target.getAttribute('aria-disabled') === 'true') {
      return { ok: false, error: 'Selected model option is disabled.' };
    }

    for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click']) {
      target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
    }
    const clickedLabel = (target.innerText || target.getAttribute('aria-label') || '')
      .trim()
      .split(/\\n+/)[0]
      .replace(/\\s+/g, ' ')
      .trim();
    const role = target.getAttribute('role') || '';
    const kind = role === 'switch' || role === 'menuitemcheckbox' ? 'toggle' : 'option';
    return { ok: true, clickedLabel, kind };
  })()`;
}

/**
 * Close the model menu safely without sending Escape (which cancels agent execution in IDE).
 */
export function buildCloseModelMenuScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    const dispatchSafeClick = (el, x = 1, y = 1) => {
      if (!el) return;
      for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click']) {
        el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y }));
      }
    };
    const trigger = findFirstVisible(CFG.modelSelectorTrigger, document);
    if (trigger && trigger.el.getAttribute('aria-expanded') === 'true') {
      const r = trigger.el.getBoundingClientRect();
      dispatchSafeClick(trigger.el, Math.round(r.left + 4), Math.round(r.top + 4));
    }
    const openMenus = Array.from(document.querySelectorAll('[role="menu"]')).filter((m) => !isExcluded(m) && isVisible(m));
    if (openMenus.length > 0) {
      const safeBlank = document.querySelector('[data-testid="autoscroll-viewport"]') || document.body;
      if (safeBlank && !openMenus.some((m) => m.contains(safeBlank))) {
        dispatchSafeClick(safeBlank, 1, 1);
      }
    }
    const stillOpen = Array.from(document.querySelectorAll('[role="menu"]')).some((m) => !isExcluded(m) && isVisible(m));
    return { closed: !stillOpen && (!trigger || trigger.el.getAttribute('aria-expanded') !== 'true') };
  })()`;
}

/**
 * Click the "View Usage" trigger inside the open model selector menu.
 */
export function buildClickViewUsageScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    let target = null;
    for (const sel of CFG.usageTriggers) {
      try {
        const list = document.querySelectorAll(sel);
        for (const el of list) {
          if (isVisible(el)) {
            target = el;
            break;
          }
        }
      } catch {}
      if (target) break;
    }
    if (!target) {
      const candidates = Array.from(
        document.querySelectorAll('[role="menu"] [role="menuitem"], [role="menu"] button, [role="menu"] a, button')
      );
      target = candidates.find((el) => {
        if (!isVisible(el)) return false;
        const text = (el.innerText || el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim().toLowerCase();
        return text === 'view usage' || text.includes('view usage') || text.includes('models & usage') || text.includes('使用量');
      }) || null;
    }
    if (!target) {
      return { ok: false, error: 'View Usage trigger not found in model menu.' };
    }
    for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click']) {
      target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
    }
    return { ok: true, label: (target.innerText || target.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim() };
  })()`;
}

/**
 * Parse Gemini hourly (5-hour) and weekly usage limit percentages from an open usage dialog/panel.
 */
export function buildReadUsageScript() {
  return `(() => {
    ${buildSharedHelpersSource()}

    const clampPct = (v) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return null;
      return Math.max(0, Math.min(100, Math.round(n)));
    };

    const detectMode = (text) => {
      const lower = String(text || '').toLowerCase();
      if (/\\bused\\b|使用済|消費/.test(lower) && !/remaining|left|残/.test(lower)) {
        return 'used';
      }
      return 'remaining';
    };

    const extractResetText = (text) => {
      const m = String(text || '').match(/(?:resets?\\s+(?:in\\s+)?[^\\n|·•]+|リセット[^\\n|·•]+)/i);
      return m ? m[0].replace(/\\s+/g, ' ').trim() : null;
    };

    const extractPctFromLines = (lines, keywordRegex) => {
      for (let i = 0; i < lines.length; i++) {
        if (!keywordRegex.test(lines[i])) continue;
        const windowLines = lines.slice(i, Math.min(lines.length, i + 4));
        const joined = windowLines.join(' ');
        const pctMatch = joined.match(/(\\d{1,3}(?:\\.\\d+)?)\\s*%/);
        if (pctMatch) {
          return {
            percent: clampPct(pctMatch[1]),
            mode: detectMode(joined),
            resetText: extractResetText(joined),
            rawLine: lines[i],
          };
        }
      }
      return null;
    };

    const sliceGeminiLines = (allLines) => {
      let startIdx = -1;
      for (let i = 0; i < allLines.length; i++) {
        const l = allLines[i].toLowerCase();
        if (l.includes('gemini')) {
          startIdx = i;
          break;
        }
      }
      if (startIdx === -1) return allLines;
      let endIdx = allLines.length;
      for (let i = startIdx + 1; i < allLines.length; i++) {
        const l = allLines[i].toLowerCase();
        if (/(claude|gpt|partner|anthropic|openai|third[- ]party)/i.test(l) && !l.includes('gemini')) {
          endIdx = i;
          break;
        }
      }
      return allLines.slice(startIdx, endIdx);
    };

    const hasUsageKeywords = (txt, el) => {
      if (!txt) return false;
      const lower = txt.toLowerCase();
      const hasNum = lower.includes('%') || Boolean(el && el.querySelector && el.querySelector('[role="progressbar"][aria-valuenow]'));
      if (!hasNum) return false;
      return /(usage|quota|limit|remaining|weekly|five hour|5[- ]?hour|hourly|使用量|上限|残り)/i.test(lower);
    };

    const findUsageRoot = () => {
      const candidates = [];
      for (const sel of CFG.usageContainers) {
        try {
          const list = Array.from(document.querySelectorAll(sel)).filter((el) => isVisible(el));
          for (const el of list) {
            if (!candidates.includes(el)) candidates.push(el);
          }
        } catch {}
      }
      for (const el of candidates) {
        const txt = (el.innerText || el.textContent || '').trim();
        if (hasUsageKeywords(txt, el)) {
          return el;
        }
      }
      // Fallback: check full document.body in case Usage opens as an inline view/route without role="dialog"
      if (document.body) {
        const bodyTxt = (document.body.innerText || document.body.textContent || '').trim();
        if (hasUsageKeywords(bodyTxt, document.body)) {
          return document.body;
        }
      }
      return null;
    };

    const root = findUsageRoot();
    if (!root) {
      return { ready: false };
    }

    const fullText = (root.innerText || root.textContent || '').trim();
    const allLines = fullText
      .split(/\\r?\\n+/)
      .map((l) => l.replace(/\\s+/g, ' ').trim())
      .filter(Boolean);

    const geminiLines = sliceGeminiLines(allLines);

    const hourlyRegex = /(five\\s*hour|5[\\s-]*h(?:our|r)?|hourly|session|5時間|時間単位)/i;
    const weeklyRegex = /(weekly|week\\b|7[\\s-]*d(?:ay)?|週次|週間|週の上限|週)/i;

    let hourly = extractPctFromLines(geminiLines, hourlyRegex);
    let weekly = extractPctFromLines(geminiLines, weeklyRegex);

    // Fallback: inspect aria-valuenow progressbars inside the usage root if text lacked '%'
    if ((!hourly || !weekly) && typeof root.querySelectorAll === 'function') {
      const bars = Array.from(root.querySelectorAll('[role="progressbar"][aria-valuenow]')).filter((b) => isVisible(b));
      for (const bar of bars) {
        const val = clampPct(bar.getAttribute('aria-valuenow'));
        if (val === null) continue;
        const ctxText = (
          (bar.getAttribute('aria-label') || '') +
          ' ' +
          (bar.parentElement?.innerText || bar.parentElement?.textContent || '')
        ).replace(/\\s+/g, ' ').trim();
        if (/(claude|gpt|partner|anthropic|openai)/i.test(ctxText) && !/gemini/i.test(ctxText)) {
          continue;
        }
        if (!hourly && hourlyRegex.test(ctxText)) {
          hourly = { percent: val, mode: detectMode(ctxText), resetText: extractResetText(ctxText), rawLine: ctxText };
        } else if (!weekly && weeklyRegex.test(ctxText)) {
          weekly = { percent: val, mode: detectMode(ctxText), resetText: extractResetText(ctxText), rawLine: ctxText };
        }
      }
    }

    const ready = Boolean(hourly || weekly);
    return {
      ready,
      hourly,
      weekly,
      hourlyPercent: hourly ? hourly.percent : null,
      weeklyPercent: weekly ? weekly.percent : null,
      rawSummary: geminiLines.slice(0, 12).join(' | ').slice(0, 400),
      fetchedAt: new Date().toISOString(),
    };
  })()`;
}

/**
 * Close any open usage dialog safely without sending Escape to the IDE chat.
 */
export function buildCloseUsageModalScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    const dispatchSafeClick = (el) => {
      if (!el) return;
      for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click']) {
        el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
      }
    };
    for (const sel of CFG.usageCloseButtons) {
      try {
        const list = document.querySelectorAll(sel);
        for (const btn of list) {
          if (isVisible(btn)) {
            dispatchSafeClick(btn);
            return { closed: true, method: 'button' };
          }
        }
      } catch {}
    }
    const dialogs = Array.from(document.querySelectorAll('[role="dialog"]')).filter((d) => isVisible(d));
    if (dialogs.length > 0) {
      const closeBtn = Array.from(dialogs[0].querySelectorAll('button')).find((b) => {
        if (!isVisible(b)) return false;
        const txt = (b.innerText || b.getAttribute('aria-label') || b.getAttribute('title') || '').trim().toLowerCase();
        return txt === 'close' || txt === '×' || txt === 'x' || txt === '閉じる' || txt === 'done';
      });
      if (closeBtn) {
        dispatchSafeClick(closeBtn);
        return { closed: true, method: 'dialog-button' };
      }
    }
    const stillOpen = Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => isVisible(d));
    return { closed: !stillOpen };
  })()`;
}

/**
 * List conversation history rows available in the IDE chat iframe sidebar DOM.
 */
export function buildListConversationsScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    const rows = [];
    const seen = new Set();
    const curPath = location.pathname || '';
    for (const sel of CFG.conversationRows) {
      try {
        for (const row of document.querySelectorAll(sel)) {
          if (seen.has(row)) continue;
          seen.add(row);
          const link = row.tagName === 'A' ? row : row.querySelector('a[href]');
          const href = (link && link.getAttribute('href')) || row.getAttribute('href') || '';
          const match = href.match(/\\/c\\/([^/?#]+)/);
          const id = match ? match[1] : '';
          const title = (row.innerText || row.textContent || '').replace(/\\s+/g, ' ').trim();
          if (!title && !id) continue;
          const active = Boolean(id && curPath.includes('/c/' + id));
          rows.push({
            index: rows.length + 1,
            id,
            title: title || id,
            href,
            active,
          });
        }
      } catch {}
    }
    return { ok: true, conversations: rows };
  })()`;
}

/**
 * Switch to a specific conversation by ID or href inside the IDE chat iframe.
 * @param {string} id
 * @param {string} [href]
 */
export function buildSelectConversationScript(id, href = '') {
  const encodedId = JSON.stringify(String(id || '').trim());
  const encodedHref = JSON.stringify(String(href || '').trim());
  return `(() => {
    ${buildSharedHelpersSource()}
    const wantedId = ${encodedId};
    const wantedHref = ${encodedHref};
    const rows = [];
    for (const sel of CFG.conversationRows) {
      try { rows.push(...document.querySelectorAll(sel)); } catch {}
    }
    const targetRow = rows.find((row) => {
      const link = row.tagName === 'A' ? row : row.querySelector('a[href]');
      const rowHref = (link && link.getAttribute('href')) || row.getAttribute('href') || '';
      if (wantedId && rowHref.includes('/c/' + wantedId)) return true;
      if (wantedHref && rowHref === wantedHref) return true;
      return false;
    });

    if (targetRow) {
      const clickable = (targetRow.tagName === 'A' ? targetRow : targetRow.querySelector('a[href]')) || targetRow;
      for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click']) {
        clickable.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
      }
      return { ok: true, method: 'click', id: wantedId };
    }

    if (wantedHref && wantedHref.startsWith('/c/')) {
      window.location.assign(wantedHref);
      return { ok: true, method: 'navigate', id: wantedId };
    }

    return { ok: false, error: 'Target conversation not found.' };
  })()`;
}

/**
 * Start a new conversation inside the IDE chat iframe.
 */
export function buildNewConversationScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    const found = findFirstVisible(CFG.newConversationButtons, document);
    if (!found) {
      return { ok: false, error: 'New conversation button not found.' };
    }
    for (const type of ['pointerdown', 'mousedown', 'mouseup', 'click']) {
      found.el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
    }
    return { ok: true };
  })()`;
}

/**
 * Inspect live IDE DOM structure to assist with selector maintenance.
 */
export function buildInspectDomScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    const container = findChatContainer();
    const input = findInputEditor(container ? container.el : null);
    const modelTrigger = findFirstVisible(CFG.modelSelectorTrigger, document);
    const idElements = Array.from(document.querySelectorAll('[id], [data-testid]'))
      .filter((el) => isVisible(el))
      .slice(0, 50)
      .map((el) => ({
        tag: el.tagName.toLowerCase(),
        id: el.id || null,
        dataTestId: el.getAttribute('data-testid'),
        className: typeof el.className === 'string' ? el.className.slice(0, 100) : '',
        textLen: (el.innerText || '').trim().length,
      }));
    const editables = Array.from(document.querySelectorAll('[contenteditable="true"], textarea'))
      .filter((el) => isVisible(el))
      .slice(0, 20)
      .map((el) => ({
        tag: el.tagName.toLowerCase(),
        id: el.id || null,
        role: el.getAttribute('role'),
        ariaLabel: el.getAttribute('aria-label'),
        placeholder: el.getAttribute('placeholder'),
        className: typeof el.className === 'string' ? el.className.slice(0, 100) : '',
      }));
    const buttons = Array.from(document.querySelectorAll('button, [role="button"]'))
      .filter((el) => !isExcluded(el) && isVisible(el))
      .slice(0, 40)
      .map((el) => ({
        text: (el.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 50),
        ariaLabel: el.getAttribute('aria-label'),
        dataTestId: el.getAttribute('data-testid'),
        disabled: Boolean(el.disabled || el.getAttribute('aria-disabled') === 'true'),
      }));
    return {
      url: location.href,
      title: document.title,
      matchedContainer: container ? { selector: container.selector, score: container.score } : null,
      matchedInput: input ? { selector: input.selector } : null,
      currentModel: modelTrigger ? (modelTrigger.el.innerText || '').replace(/\\s+/g, ' ').trim() : null,
      idElements,
      editables,
      buttons,
      iframeCount: document.querySelectorAll('iframe, webview').length,
    };
  })()`;
}

/**
 * Inspect VS Code / Antigravity workbench DOM for dirty (unsaved) editor tabs,
 * dirty indicators in window title / explorer, and any visible "Do you want to save?" dialog.
 */
export function buildInspectWorkbenchUnsavedScript() {
  return `(() => {
    ${buildSharedHelpersSource()}
    const dirtyTabs = [];
    const seen = new Set();
    const addDirty = (rawName) => {
      const cleaned = String(rawName || '')
        .replace(/[●•*]/g, '')
        .replace(/\s*[,，]\s*(dirty|unsaved|未保存).*$/i, '')
        .replace(/\s*\((dirty|unsaved|未保存)\)$/i, '')
        .replace(/\s+/g, ' ')
        .trim();
      const name = cleaned || '無題のファイル';
      if (!seen.has(name)) {
        seen.add(name);
        dirtyTabs.push(name);
      }
    };

    // 1. Standard VS Code / Antigravity dirty tabs (including scrolled tabs in .tabs-container)
    const tabSelectors = [
      '.tabs-container .tab.dirty',
      '.editor-group-container .tab.dirty',
      '[role="tab"].dirty',
      '.title.tabs .tab.dirty',
      '.monaco-workbench .tab[class*="dirty"]',
      '.tabs-container .tab[aria-label*="dirty" i]',
      '.tabs-container .tab[aria-label*="unsaved" i]',
      '.tabs-container .tab[aria-label*="未保存"]',
    ];
    for (const tab of document.querySelectorAll(tabSelectors.join(', '))) {
      const labelEl = tab.querySelector('.label-name, .monaco-icon-name-container, a.label-name');
      let name = labelEl ? (labelEl.textContent || '').trim() : '';
      if (!name) {
        const aria = (tab.getAttribute('aria-label') || tab.getAttribute('title') || '').trim();
        name = aria.split(',')[0].trim();
      }
      addDirty(name);
    }

    // 2. Tabs containing VS Code's dirty dot icon (.codicon-close-dirty / .codicon-circle-filled)
    for (const dot of document.querySelectorAll('.tabs-container .codicon-close-dirty, .editor-group-container .codicon-close-dirty, .tab .codicon-circle-filled')) {
      const tab = dot.closest('.tab, [role="tab"]');
      if (!tab) continue;
      const labelEl = tab.querySelector('.label-name, .monaco-icon-name-container, a.label-name');
      let name = labelEl ? (labelEl.textContent || '').trim() : '';
      if (!name) {
        const aria = (tab.getAttribute('aria-label') || tab.getAttribute('title') || '').trim();
        name = aria.split(',')[0].trim();
      }
      addDirty(name);
    }

    // 3. Single-editor / non-tab dirty title label or Open Editors dirty rows
    for (const el of document.querySelectorAll('.editor-group-container .title.dirty, .title-label.dirty, .open-editors .monaco-list-row.dirty')) {
      const labelEl = el.querySelector('.label-name, .monaco-icon-name-container');
      const name = labelEl ? (labelEl.textContent || '').trim() : (el.getAttribute('aria-label') || el.textContent || '').trim();
      if (name) addDirty(name.split(',')[0]);
    }

    // 4. Window title / document.title dirty bullet ("● filename - workspace - Antigravity")
    const titleCandidates = [
      document.title || '',
      (document.querySelector('.window-title')?.textContent || ''),
    ];
    for (const t of titleCandidates) {
      const trimmed = String(t).trim();
      if (/[●•]/.test(trimmed)) {
        const segments = trimmed.split(/\s+[-—–]\s+/);
        const dirtySeg = segments.find((s) => /[●•]/.test(s)) || trimmed;
        const cleanedSeg = dirtySeg.replace(/[●•*]/g, '').trim();
        if (cleanedSeg) addDirty(cleanedSeg);
      }
    }

    let dialog = null;
    const dialogSelectors = ['.monaco-dialog-box', '.dialog-modal-block [role="dialog"]', '[role="alertdialog"]'];
    for (const sel of dialogSelectors) {
      const box = document.querySelector(sel);
      if (!box || !isVisible(box)) continue;
      const msgEl = box.querySelector('.dialog-message-text, h1, h2, [id*="dialog-message"]');
      const detailEl = box.querySelector('.dialog-message-detail, p');
      const message = msgEl ? (msgEl.innerText || msgEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
      const detail = detailEl && detailEl !== msgEl ? (detailEl.innerText || detailEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
      const btns = Array.from(box.querySelectorAll('.dialog-buttons-row .monaco-button, .dialog-buttons-row button, button, [role="button"]'))
        .filter((b) => isVisible(b))
        .map((b, idx) => ({
          index: idx,
          label: (b.innerText || b.textContent || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim(),
        }))
        .filter((b) => b.label.length > 0 && b.label.length <= 40);

      const fullText = (message + ' ' + detail + ' ' + btns.map((b) => b.label).join(' ')).toLowerCase();
      const isSaveDialog =
        /save|unsaved|保存|未保存|revert|元に戻す/.test(fullText) &&
        btns.length > 0;
      if (isSaveDialog) {
        dialog = { message, detail, buttons: btns };
        break;
      }
    }

    return {
      title: document.title || '',
      dirtyFiles: dirtyTabs,
      hasDialog: Boolean(dialog),
      dialog,
    };
  })()`;
}

/**
 * Click/focus the N-th dirty editor tab in the VS Code / Antigravity workbench.
 * @param {number} [index=0]
 */
export function buildFocusDirtyTabScript(index = 0) {
  const safeIndex = Math.max(0, Number(index) || 0);
  return `(() => {
    ${buildSharedHelpersSource()}
    const seen = new Set();
    const tabs = [];
    const selectors = [
      '.tabs-container .tab.dirty',
      '.editor-group-container .tab.dirty',
      '[role="tab"].dirty',
      '.monaco-workbench .tab[class*="dirty"]',
      '.tabs-container .tab[aria-label*="dirty" i]',
      '.tabs-container .tab[aria-label*="unsaved" i]',
      '.tabs-container .tab[aria-label*="未保存"]',
    ];
    for (const el of document.querySelectorAll(selectors.join(', '))) {
      if (!seen.has(el)) {
        seen.add(el);
        tabs.push(el);
      }
    }
    for (const dot of document.querySelectorAll('.tabs-container .codicon-close-dirty, .editor-group-container .codicon-close-dirty, .tab .codicon-circle-filled')) {
      const tab = dot.closest('.tab, [role="tab"]');
      if (tab && !seen.has(tab)) {
        seen.add(tab);
        tabs.push(tab);
      }
    }
    if (tabs.length === 0) {
      return { ok: false, count: 0 };
    }
    const target = tabs[${safeIndex}] || tabs[0];
    try {
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } catch {}
    target.click();
    const labelEl = target.querySelector('.label-name, .monaco-icon-name-container, a.label-name');
    const name = labelEl
      ? (labelEl.textContent || '').replace(/\s+/g, ' ').trim()
      : (target.getAttribute('aria-label') || '').split(',')[0].trim();
    return { ok: true, count: tabs.length, fileName: name };
  })()`;
}

/**
 * Click a button inside a visible VS Code / Antigravity workbench dialog (Save / Don't Save / Cancel / Revert).
 * @param {'save' | 'discard' | 'cancel' | 'revert'} action
 */
export function buildClickWorkbenchDialogButtonScript(action) {
  const serializedAction = JSON.stringify(String(action || ''));
  return `(() => {
    ${buildSharedHelpersSource()}
    const action = ${serializedAction};
    const dialogSelectors = ['.monaco-dialog-box', '.dialog-modal-block [role="dialog"]', '[role="alertdialog"]'];
    let box = null;
    for (const sel of dialogSelectors) {
      const candidate = document.querySelector(sel);
      if (candidate && isVisible(candidate)) {
        box = candidate;
        break;
      }
    }
    if (!box) {
      return { ok: false, foundDialog: false, error: 'Dialog not found.' };
    }

    const btns = Array.from(
      box.querySelectorAll('.dialog-buttons-row .monaco-button, .dialog-buttons-row button, button, [role="button"]')
    ).filter((b) => isVisible(b));

    const matchers = {
      save: (t) => /(^|\b)(save|save all|保存|すべて保存)(\b|$)/i.test(t) && !/don'?t|保存しない|破棄/i.test(t),
      discard: (t) => /don'?t\s*save|保存しない|破棄|discard|revert|元に戻す/i.test(t),
      cancel: (t) => /cancel|キャンセル|閉じる|close/i.test(t),
      revert: (t) => /revert|元に戻す|ok|はい|yes/i.test(t),
    };

    const matcher = matchers[action] || ((t) => t.toLowerCase() === action.toLowerCase());
    let chosen = null;
    for (const b of btns) {
      const label = (b.innerText || b.textContent || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
      if (matcher(label)) {
        chosen = { el: b, label };
        break;
      }
    }
    if (!chosen) {
      return { ok: false, foundDialog: true, error: 'Matching dialog button not found.' };
    }
    chosen.el.click();
    return { ok: true, foundDialog: true, clickedLabel: chosen.label };
  })()`;
}
