import {
  localizeActionLabel,
  localizeCurrentModel,
  localizeDomTree,
  localizeEffortLabel,
  localizeModelDescription,
  localizeModelLabel,
} from '/ja-localize.js';

const el = {
  loginView: document.getElementById('login-view'),
  chatView: document.getElementById('chat-view'),
  loginForm: document.getElementById('login-form'),
  passwordInput: document.getElementById('password-input'),
  togglePasswordBtn: document.getElementById('toggle-password-btn'),
  loginError: document.getElementById('login-error'),
  loginSubmitBtn: document.getElementById('login-submit-btn'),

  statusDot: document.getElementById('status-dot'),
  statusText: document.getElementById('status-text'),
  targetTitle: document.getElementById('target-title'),
  workspaceBtn: document.getElementById('workspace-btn'),
  historyBtn: document.getElementById('history-btn'),
  viewModeBtn: document.getElementById('view-mode-btn'),
  reconnectBtn: document.getElementById('reconnect-btn'),
  logoutBtn: document.getElementById('logout-btn'),

  chatScroll: document.getElementById('chat-scroll'),
  emptyGuide: document.getElementById('empty-guide'),
  emptyGuideTitle: document.getElementById('empty-guide-title'),
  emptyGuideDesc: document.getElementById('empty-guide-desc'),
  messagesContainer: document.getElementById('messages-container'),
  generatingPill: document.getElementById('generating-pill'),
  scrollBottomBtn: document.getElementById('scroll-bottom-btn'),

  actionBar: document.getElementById('action-bar'),
  actionButtons: document.getElementById('action-buttons'),

  composerForm: document.getElementById('composer-form'),
  messageInput: document.getElementById('message-input'),
  sendBtn: document.getElementById('send-btn'),
  modelPickerBtn: document.getElementById('model-picker-btn'),
  currentModelLabel: document.getElementById('current-model-label'),
  modelModal: document.getElementById('model-modal'),
  modelModalClose: document.getElementById('model-modal-close'),
  modelLoading: document.getElementById('model-loading'),
  modelList: document.getElementById('model-list'),
  workspaceModal: document.getElementById('workspace-modal'),
  workspaceModalClose: document.getElementById('workspace-modal-close'),
  workspaceRootLabel: document.getElementById('workspace-root-label'),
  workspaceCreateForm: document.getElementById('workspace-create-form'),
  workspaceNewName: document.getElementById('workspace-new-name'),
  workspaceCreateBtn: document.getElementById('workspace-create-btn'),
  workspaceSearchInput: document.getElementById('workspace-search-input'),
  workspaceLoading: document.getElementById('workspace-loading'),
  workspaceList: document.getElementById('workspace-list'),
  conversationModal: document.getElementById('conversation-modal'),
  conversationModalClose: document.getElementById('conversation-modal-close'),
  newConversationBtn: document.getElementById('new-conversation-btn'),
  conversationLoading: document.getElementById('conversation-loading'),
  conversationList: document.getElementById('conversation-list'),
  toast: document.getElementById('toast'),
};

const appState = {
  authenticated: false,
  viewMode: 'structured', // 'structured' | 'snapshot'
  cdpStatus: { state: 'disconnected', lastError: null, targetTitle: null },
  bridgeState: {
    hasContainer: false,
    hasInput: false,
    currentModel: null,
    currentWorkspace: null,
    isGenerating: false,
    actions: [],
    messages: [],
    snapshotHtml: '',
  },
  workspaceData: {
    root: '',
    currentWorkspace: null,
    folders: [],
  },
  ws: null,
  wsReconnectDelay: 1000,
  wsReconnectTimer: null,
  sending: false,
  toastTimer: null,
};

function showToast(message, durationMs = 2600) {
  el.toast.textContent = message;
  el.toast.hidden = false;
  if (appState.toastTimer) clearTimeout(appState.toastTimer);
  appState.toastTimer = setTimeout(() => {
    el.toast.hidden = true;
  }, durationMs);
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (res.status === 401 && url !== '/api/auth/login') {
    switchToLogin();
    throw new Error('セッションが切れました。再度ログインしてください。');
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new Error(data?.error || `HTTP ${res.status}`);
  }
  return data;
}

function isNearBottom() {
  const threshold = 80;
  return (
    el.chatScroll.scrollHeight - el.chatScroll.scrollTop - el.chatScroll.clientHeight <= threshold
  );
}

function scrollToBottom(smooth = false) {
  el.chatScroll.scrollTo({
    top: el.chatScroll.scrollHeight,
    behavior: smooth ? 'smooth' : 'auto',
  });
  el.scrollBottomBtn.hidden = true;
}

function enhanceCodeBlocks(root) {
  const pres = root.querySelectorAll('pre');
  for (const pre of pres) {
    if (pre.parentElement?.classList.contains('code-wrap')) continue;
    const wrapper = document.createElement('div');
    wrapper.className = 'code-wrap';
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'code-copy-btn';
    copyBtn.textContent = 'コピー';
    copyBtn.addEventListener('click', async () => {
      const codeText = pre.innerText || pre.textContent || '';
      try {
        await navigator.clipboard.writeText(codeText);
        copyBtn.textContent = '済';
      } catch {
        const ta = document.createElement('textarea');
        ta.value = codeText;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        copyBtn.textContent = '済';
      }
      setTimeout(() => {
        copyBtn.textContent = 'コピー';
      }, 1500);
    });
    pre.parentNode.insertBefore(wrapper, pre);
    wrapper.appendChild(copyBtn);
    wrapper.appendChild(pre);
  }
}

function renderStatus() {
  const status = appState.cdpStatus || { state: 'disconnected' };
  el.statusDot.className = `status-dot ${status.state || 'disconnected'}`;

  if (status.state === 'connected') {
    el.statusText.textContent = 'IDE 接続中';
    el.targetTitle.textContent =
      appState.bridgeState?.currentWorkspace || status.targetTitle || 'Antigravity IDE';
  } else if (status.state === 'connecting') {
    el.statusText.textContent = '接続試行中...';
    el.targetTitle.textContent = status.cdpEndpoint || '127.0.0.1:9000';
  } else {
    el.statusText.textContent = 'IDE 未接続';
    el.targetTitle.textContent = status.lastError || 'CDP ポート 9000 を待機中';
  }
  updateSendButtonState();
}

function renderMessages() {
  const wasNearBottom = isNearBottom();
  const state = appState.bridgeState;
  const connected = appState.cdpStatus?.state === 'connected';

  el.messagesContainer.innerHTML = '';

  const hasStructured = Array.isArray(state.messages) && state.messages.length > 0;
  const hasSnapshot = Boolean(state.snapshotHtml && state.snapshotHtml.trim());

  if (!connected || (!hasStructured && !hasSnapshot)) {
    el.emptyGuide.hidden = false;
    if (!connected) {
      el.emptyGuideTitle.textContent = 'IDE との接続を待機中';
      el.emptyGuideDesc.innerHTML =
        'PC 上で Antigravity IDE を <code>--remote-debugging-port=9000</code> 付きで起動し、「再接続」を押してください。';
    } else {
      el.emptyGuideTitle.textContent = 'チャット履歴がまだありません';
      el.emptyGuideDesc.textContent =
        'Antigravity IDE 側でチャットパネルを開くか、下の入力欄からメッセージを送信してください。';
    }
  } else {
    el.emptyGuide.hidden = true;

    if (appState.viewMode === 'structured' && hasStructured) {
      for (const msg of state.messages) {
        const card = document.createElement('article');
        card.className = `msg-card ${msg.role === 'user' ? 'user' : 'assistant'}`;
        card.dataset.messageId = msg.id || '';

        const roleLabel = document.createElement('div');
        roleLabel.className = 'msg-role';
        roleLabel.textContent = msg.role === 'user' ? 'あなた' : 'Antigravity';

        const body = document.createElement('div');
        body.className = 'msg-body';
        if (msg.html && msg.html.trim()) {
          body.innerHTML = msg.html;
        } else {
          body.textContent = msg.text || '';
        }
        localizeDomTree(body);
        enhanceCodeBlocks(body);

        card.appendChild(roleLabel);
        card.appendChild(body);
        el.messagesContainer.appendChild(card);
      }
    } else if (hasSnapshot) {
      const snap = document.createElement('div');
      snap.className = 'snapshot-body';
      snap.innerHTML = state.snapshotHtml;
      localizeDomTree(snap);
      enhanceCodeBlocks(snap);
      el.messagesContainer.appendChild(snap);
    }
  }

  el.generatingPill.hidden = !state.isGenerating;

  if (wasNearBottom) {
    requestAnimationFrame(() => scrollToBottom(false));
  } else {
    el.scrollBottomBtn.hidden = false;
  }
}

function renderActions() {
  const actions = Array.isArray(appState.bridgeState.actions) ? appState.bridgeState.actions : [];
  el.actionButtons.innerHTML = '';

  if (actions.length === 0) {
    el.actionBar.hidden = true;
    return;
  }

  el.actionBar.hidden = false;
  for (const act of actions) {
    const displayLabel = localizeActionLabel(act.label);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `action-btn ${act.category || 'approve'}`;
    btn.textContent = displayLabel;
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        await apiFetch('/api/action', {
          method: 'POST',
          body: JSON.stringify({ actionId: act.id, label: act.label }),
        });
        showToast(`実行: ${displayLabel}`);
      } catch (err) {
        showToast(err.message);
        btn.disabled = false;
      }
    });
    el.actionButtons.appendChild(btn);
  }
}

function renderModelBar() {
  const connected = appState.cdpStatus?.state === 'connected';
  const modelName = appState.bridgeState?.currentModel;
  el.currentModelLabel.textContent = modelName
    ? localizeCurrentModel(modelName)
    : connected
      ? 'モデル選択'
      : '未接続';
  el.modelPickerBtn.disabled = !connected;
}

function renderAll() {
  renderStatus();
  renderModelBar();
  renderMessages();
  renderActions();
}

function updateSendButtonState() {
  const hasText = el.messageInput.value.trim().length > 0;
  const connected = appState.cdpStatus?.state === 'connected';
  el.sendBtn.disabled = appState.sending || !hasText || !connected;
}

function autoResizeInput() {
  el.messageInput.style.height = 'auto';
  el.messageInput.style.height = `${Math.min(el.messageInput.scrollHeight, 140)}px`;
}

function closeWebSocket() {
  if (appState.wsReconnectTimer) {
    clearTimeout(appState.wsReconnectTimer);
    appState.wsReconnectTimer = null;
  }
  if (appState.ws) {
    try {
      appState.ws.onclose = null;
      appState.ws.close();
    } catch {}
    appState.ws = null;
  }
}

function connectWebSocket() {
  if (!appState.authenticated) return;
  closeWebSocket();

  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${proto}//${location.host}/ws`;
  const ws = new WebSocket(wsUrl);
  appState.ws = ws;

  ws.onopen = () => {
    appState.wsReconnectDelay = 1000;
  };

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.type === 'status') {
        appState.cdpStatus = msg.data;
        renderStatus();
        renderModelBar();
        renderMessages();
      } else if (msg.type === 'state') {
        appState.bridgeState = msg.data;
        renderStatus();
        renderModelBar();
        renderMessages();
        renderActions();
      }
    } catch {}
  };

  ws.onclose = () => {
    if (!appState.authenticated) return;
    const delay = appState.wsReconnectDelay;
    appState.wsReconnectDelay = Math.min(delay * 2, 10000);
    appState.wsReconnectTimer = setTimeout(() => {
      connectWebSocket();
    }, delay);
  };
}

function switchToLogin() {
  appState.authenticated = false;
  closeWebSocket();
  el.chatView.hidden = true;
  el.loginView.hidden = false;
  el.passwordInput.focus();
}

async function switchToChat() {
  appState.authenticated = true;
  el.loginView.hidden = true;
  el.chatView.hidden = false;
  try {
    const initial = await apiFetch('/api/state');
    if (initial.status) appState.cdpStatus = initial.status;
    if (initial.state) appState.bridgeState = initial.state;
    renderAll();
    scrollToBottom(false);
  } catch (err) {
    showToast(err.message);
  }
  connectWebSocket();
}

// Event Listeners
el.togglePasswordBtn.addEventListener('click', () => {
  const isPw = el.passwordInput.type === 'password';
  el.passwordInput.type = isPw ? 'text' : 'password';
  el.togglePasswordBtn.textContent = isPw ? '隠す' : '表示';
});

el.loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.loginError.hidden = true;
  el.loginSubmitBtn.disabled = true;
  try {
    await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password: el.passwordInput.value }),
    });
    el.passwordInput.value = '';
    await switchToChat();
  } catch (err) {
    el.loginError.textContent = err.message;
    el.loginError.hidden = false;
  } finally {
    el.loginSubmitBtn.disabled = false;
  }
});

el.logoutBtn.addEventListener('click', async () => {
  try {
    await apiFetch('/api/auth/logout', { method: 'POST' });
  } catch {}
  switchToLogin();
});

el.reconnectBtn.addEventListener('click', async () => {
  el.reconnectBtn.disabled = true;
  try {
    const res = await apiFetch('/api/reconnect', { method: 'POST' });
    if (res.status) appState.cdpStatus = res.status;
    renderAll();
    showToast('IDE へ再接続しました');
  } catch (err) {
    showToast(`再接続エラー: ${err.message}`);
  } finally {
    el.reconnectBtn.disabled = false;
  }
});

el.viewModeBtn.addEventListener('click', () => {
  appState.viewMode = appState.viewMode === 'structured' ? 'snapshot' : 'structured';
  el.viewModeBtn.classList.toggle('active', appState.viewMode === 'snapshot');
  el.viewModeBtn.textContent = appState.viewMode === 'snapshot' ? 'チャット' : '原文';
  renderMessages();
});

el.chatScroll.addEventListener('scroll', () => {
  el.scrollBottomBtn.hidden = isNearBottom();
});

el.scrollBottomBtn.addEventListener('click', () => {
  scrollToBottom(true);
});

el.messageInput.addEventListener('input', () => {
  autoResizeInput();
  updateSendButtonState();
});

el.messageInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    if (!el.sendBtn.disabled) {
      el.composerForm.requestSubmit();
    }
  }
});

el.composerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = el.messageInput.value.trim();
  if (!text || appState.sending) return;

  appState.sending = true;
  updateSendButtonState();
  el.messageInput.value = '';
  autoResizeInput();

  try {
    await apiFetch('/api/message', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    scrollToBottom(true);
  } catch (err) {
    el.messageInput.value = text;
    autoResizeInput();
    showToast(`送信失敗: ${err.message}`);
  } finally {
    appState.sending = false;
    updateSendButtonState();
  }
});

function closeModelModal() {
  el.modelModal.hidden = true;
}

async function applyModelSelection(payload, fallbackText) {
  el.modelList.querySelectorAll('button').forEach((b) => {
    b.disabled = true;
  });
  try {
    const res = await apiFetch('/api/model', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.currentModel) {
      appState.bridgeState.currentModel = res.currentModel;
      renderModelBar();
    }
    showToast(`変更: ${res.clickedLabel || fallbackText}`);
    return res;
  } catch (err) {
    showToast(`変更失敗: ${err.message}`);
    el.modelList.querySelectorAll('button').forEach((b) => {
      b.disabled = false;
    });
    throw err;
  }
}

function createSubmenuDrawer(pathArr, containerEl) {
  const drawer = document.createElement('div');
  drawer.className = 'sub-model-drawer';
  drawer.hidden = true;
  containerEl.appendChild(drawer);

  const toggleOrLoad = async () => {
    const siblings = containerEl.parentElement
      ? containerEl.parentElement.querySelectorAll(':scope > .model-group > .sub-model-drawer')
      : [];
    siblings.forEach((d) => {
      if (d !== drawer) d.hidden = true;
    });

    if (!drawer.hidden && drawer.dataset.loaded === 'true') {
      drawer.hidden = true;
      return;
    }

    drawer.hidden = false;
    if (drawer.dataset.loaded === 'true') return;
    drawer.innerHTML = '<span class="effort-loading">読み込み中...</span>';

    try {
      const qs = new URLSearchParams({ path: pathArr.join(',') });
      const data = await apiFetch(`/api/models/submenu?${qs.toString()}`);
      drawer.innerHTML = '';
      drawer.dataset.loaded = 'true';

      const subItems = Array.isArray(data.items) ? data.items : [];
      if (subItems.length === 0) {
        drawer.innerHTML = '<span class="effort-loading">選択肢が見つかりませんでした</span>';
        return;
      }

      if (data.kind === 'efforts') {
        const chipRow = document.createElement('div');
        chipRow.className = 'effort-drawer';
        for (const ef of subItems) {
          const efDisplay = localizeEffortLabel(ef.label);
          const efBtn = document.createElement('button');
          efBtn.type = 'button';
          efBtn.className = `effort-chip-btn${ef.selected ? ' selected' : ''}`;
          efBtn.disabled = Boolean(ef.disabled);
          efBtn.textContent = ef.selected ? `${efDisplay} ✓` : efDisplay;
          efBtn.addEventListener('click', async () => {
            await applyModelSelection(
              { path: pathArr, effort: ef.label },
              `${pathArr.map(localizeModelLabel).join(' › ')} (${efDisplay})`
            );
            closeModelModal();
          });
          chipRow.appendChild(efBtn);
        }
        drawer.appendChild(chipRow);
        return;
      }

      for (const sub of subItems) {
        const subGroup = document.createElement('div');
        subGroup.className = 'model-group';

        const subBtn = document.createElement('button');
        subBtn.type = 'button';
        subBtn.className = `model-option-btn sub-model-btn${sub.selected ? ' selected' : ''}`;
        subBtn.disabled = Boolean(sub.disabled);

        const textCol = document.createElement('div');
        textCol.className = 'model-option-text';

        const title = document.createElement('span');
        title.className = 'model-option-title';
        title.textContent = localizeModelLabel(sub.label);
        textCol.appendChild(title);

        if (sub.description) {
          const desc = document.createElement('span');
          desc.className = 'model-option-desc';
          desc.textContent = localizeModelDescription(sub.description);
          textCol.appendChild(desc);
        }

        const pill = document.createElement('span');
        pill.className = 'model-option-state check';
        pill.textContent = sub.hasSubmenu ? (sub.selected ? '✓ ▾' : '▾') : sub.selected ? '✓' : '';

        subBtn.appendChild(textCol);
        if (pill.textContent) subBtn.appendChild(pill);
        subGroup.appendChild(subBtn);

        if (sub.hasSubmenu) {
          const childLoader = createSubmenuDrawer([...pathArr, sub.label], subGroup);
          subBtn.addEventListener('click', childLoader);
        } else {
          subBtn.addEventListener('click', async () => {
            await applyModelSelection({ path: pathArr, label: sub.label }, localizeModelLabel(sub.label));
            closeModelModal();
          });
        }
        drawer.appendChild(subGroup);
      }
    } catch (err) {
      drawer.innerHTML = `<span class="effort-loading">取得失敗: ${err.message}</span>`;
    }
  };

  return toggleOrLoad;
}

function renderModelItems(items) {
  el.modelList.innerHTML = '';
  if (!Array.isArray(items) || items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'model-loading';
    empty.textContent = '選択可能なモデル項目が見つかりませんでした。';
    el.modelList.appendChild(empty);
    return;
  }

  let autoExpandFn = null;

  for (const item of items) {
    const group = document.createElement('div');
    group.className = 'model-group';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `model-option-btn${item.selected ? ' selected' : ''}`;
    btn.disabled = Boolean(item.disabled);

    const textCol = document.createElement('div');
    textCol.className = 'model-option-text';

    const title = document.createElement('span');
    title.className = 'model-option-title';
    title.textContent = localizeModelLabel(item.label);
    textCol.appendChild(title);

    if (item.description) {
      const desc = document.createElement('span');
      desc.className = 'model-option-desc';
      desc.textContent = localizeModelDescription(item.description);
      textCol.appendChild(desc);
    }

    const statePill = document.createElement('span');
    if (item.kind === 'toggle') {
      statePill.className = `model-option-state ${item.selected ? 'on' : 'off'}`;
      statePill.textContent = item.selected ? 'ON' : 'OFF';
    } else if (item.hasSubmenu) {
      statePill.className = 'model-option-state check';
      statePill.textContent = item.selected ? '✓ ▾' : '▾';
    } else if (item.selected) {
      statePill.className = 'model-option-state check';
      statePill.textContent = '✓';
    }

    btn.appendChild(textCol);
    if (statePill.textContent) btn.appendChild(statePill);
    group.appendChild(btn);

    if (item.hasSubmenu) {
      const openDrawer = createSubmenuDrawer([item.label], group);
      btn.addEventListener('click', openDrawer);
      if (item.selected && !autoExpandFn) {
        autoExpandFn = openDrawer;
      }
    } else {
      btn.addEventListener('click', async () => {
        await applyModelSelection({ index: item.index, label: item.label }, item.label);
        if (item.kind === 'toggle') {
          await loadAndShowModels();
        } else {
          closeModelModal();
        }
      });
    }

    el.modelList.appendChild(group);
  }

  if (autoExpandFn) {
    autoExpandFn();
  }
}

async function loadAndShowModels() {
  el.modelModal.hidden = false;
  el.modelLoading.hidden = false;
  el.modelList.innerHTML = '';
  try {
    const data = await apiFetch('/api/models');
    if (data.currentModel) {
      appState.bridgeState.currentModel = data.currentModel;
      renderModelBar();
    }
    el.modelLoading.hidden = true;
    renderModelItems(data.items);
  } catch (err) {
    el.modelLoading.hidden = true;
    showToast(`モデル一覧取得失敗: ${err.message}`);
    closeModelModal();
  }
}

el.modelPickerBtn.addEventListener('click', () => {
  loadAndShowModels();
});

el.modelModalClose.addEventListener('click', closeModelModal);

el.modelModal.addEventListener('click', (e) => {
  if (e.target === el.modelModal) {
    closeModelModal();
  }
});

// Workspace management modal
function closeWorkspaceModal() {
  el.workspaceModal.hidden = true;
}

function renderWorkspaceList() {
  const q = (el.workspaceSearchInput.value || '').trim().toLowerCase();
  const folders = Array.isArray(appState.workspaceData.folders) ? appState.workspaceData.folders : [];
  const currentWs = (appState.bridgeState?.currentWorkspace || appState.workspaceData.currentWorkspace || '').toLowerCase();

  el.workspaceList.innerHTML = '';
  const filtered = q ? folders.filter((f) => f.name.toLowerCase().includes(q)) : folders;

  if (filtered.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'model-loading';
    empty.textContent = '一致するフォルダがありません。';
    el.workspaceList.appendChild(empty);
    return;
  }

  for (const folder of filtered) {
    const isCurrent = Boolean(currentWs && folder.path.toLowerCase() === currentWs);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `model-option-btn${isCurrent ? ' selected' : ''}`;

    const textCol = document.createElement('div');
    textCol.className = 'model-option-text';

    const title = document.createElement('span');
    title.className = 'model-option-title';
    title.textContent = folder.name;
    textCol.appendChild(title);

    const desc = document.createElement('span');
    desc.className = 'model-option-desc';
    desc.textContent = folder.path;
    textCol.appendChild(desc);

    btn.appendChild(textCol);

    if (isCurrent) {
      const pill = document.createElement('span');
      pill.className = 'model-option-state check';
      pill.textContent = '✓';
      btn.appendChild(pill);
    }

    btn.addEventListener('click', async () => {
      el.workspaceList.querySelectorAll('button').forEach((b) => {
        b.disabled = true;
      });
      try {
        await apiFetch('/api/workspaces/open', {
          method: 'POST',
          body: JSON.stringify({ name: folder.name }),
        });
        showToast(`フォルダ切替: ${folder.name}（数秒で反映されます）`, 3500);
        closeWorkspaceModal();
      } catch (err) {
        showToast(`切替失敗: ${err.message}`);
        el.workspaceList.querySelectorAll('button').forEach((b) => {
          b.disabled = false;
        });
      }
    });

    el.workspaceList.appendChild(btn);
  }
}

async function openWorkspaceModal() {
  el.workspaceModal.hidden = false;
  el.workspaceLoading.hidden = false;
  el.workspaceList.innerHTML = '';
  el.workspaceSearchInput.value = '';
  try {
    const data = await apiFetch('/api/workspaces');
    appState.workspaceData = data;
    el.workspaceRootLabel.textContent = `ルート: ${data.root || ''}`;
    el.workspaceLoading.hidden = true;
    renderWorkspaceList();
  } catch (err) {
    el.workspaceLoading.hidden = true;
    showToast(`フォルダ一覧取得失敗: ${err.message}`);
    closeWorkspaceModal();
  }
}

el.workspaceBtn.addEventListener('click', openWorkspaceModal);
el.workspaceModalClose.addEventListener('click', closeWorkspaceModal);
el.workspaceModal.addEventListener('click', (e) => {
  if (e.target === el.workspaceModal) closeWorkspaceModal();
});
el.workspaceSearchInput.addEventListener('input', renderWorkspaceList);

el.workspaceCreateForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = el.workspaceNewName.value.trim();
  if (!name) return;
  el.workspaceCreateBtn.disabled = true;
  try {
    await apiFetch('/api/workspaces/create', {
      method: 'POST',
      body: JSON.stringify({ name, openAfterCreate: true }),
    });
    el.workspaceNewName.value = '';
    showToast(`作成して開きました: ${name}`, 3500);
    closeWorkspaceModal();
  } catch (err) {
    showToast(`作成失敗: ${err.message}`);
  } finally {
    el.workspaceCreateBtn.disabled = false;
  }
});

// Conversation history modal
function closeConversationModal() {
  el.conversationModal.hidden = true;
}

async function openConversationModal() {
  el.conversationModal.hidden = false;
  el.conversationLoading.hidden = false;
  el.conversationList.innerHTML = '';
  try {
    const data = await apiFetch('/api/conversations');
    const list = Array.isArray(data.conversations) ? data.conversations : [];
    el.conversationLoading.hidden = true;

    if (list.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'model-loading';
      empty.textContent = 'チャット履歴が見つかりませんでした。';
      el.conversationList.appendChild(empty);
      return;
    }

    for (const conv of list) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `model-option-btn${conv.active ? ' selected' : ''}`;

      const textCol = document.createElement('div');
      textCol.className = 'model-option-text';
      const title = document.createElement('span');
      title.className = 'model-option-title';
      title.textContent = conv.title;
      textCol.appendChild(title);
      btn.appendChild(textCol);

      if (conv.active) {
        const pill = document.createElement('span');
        pill.className = 'model-option-state check';
        pill.textContent = '✓';
        btn.appendChild(pill);
      }

      btn.addEventListener('click', async () => {
        el.conversationList.querySelectorAll('button').forEach((b) => {
          b.disabled = true;
        });
        try {
          await apiFetch('/api/conversations/select', {
            method: 'POST',
            body: JSON.stringify({ id: conv.id, href: conv.href }),
          });
          showToast(`履歴切替: ${conv.title}`);
          closeConversationModal();
        } catch (err) {
          showToast(`切替失敗: ${err.message}`);
          el.conversationList.querySelectorAll('button').forEach((b) => {
            b.disabled = false;
          });
        }
      });

      el.conversationList.appendChild(btn);
    }
  } catch (err) {
    el.conversationLoading.hidden = true;
    showToast(`履歴取得失敗: ${err.message}`);
    closeConversationModal();
  }
}

el.historyBtn.addEventListener('click', openConversationModal);
el.conversationModalClose.addEventListener('click', closeConversationModal);
el.conversationModal.addEventListener('click', (e) => {
  if (e.target === el.conversationModal) closeConversationModal();
});
el.newConversationBtn.addEventListener('click', async () => {
  el.newConversationBtn.disabled = true;
  try {
    await apiFetch('/api/conversations/new', { method: 'POST' });
    showToast('新しいチャットを開始しました');
    closeConversationModal();
  } catch (err) {
    showToast(`開始失敗: ${err.message}`);
  } finally {
    el.newConversationBtn.disabled = false;
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && appState.authenticated) {
    if (!appState.ws || appState.ws.readyState !== WebSocket.OPEN) {
      connectWebSocket();
    }
    apiFetch('/api/state')
      .then((data) => {
        if (data.status) appState.cdpStatus = data.status;
        if (data.state) appState.bridgeState = data.state;
        renderAll();
      })
      .catch(() => {});
  }
});

async function bootstrap() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  try {
    const authStatus = await apiFetch('/api/auth/status');
    if (authStatus.authenticated) {
      await switchToChat();
      return;
    }
  } catch {}
  switchToLogin();
}

bootstrap();
