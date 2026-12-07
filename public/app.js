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
  psBtn: document.getElementById('ps-btn'),
  historyBtn: document.getElementById('history-btn'),
  viewModeBtn: document.getElementById('view-mode-btn'),
  notifyToggleBtn: document.getElementById('notify-toggle-btn'),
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
  queueBar: document.getElementById('queue-bar'),
  queueCountLabel: document.getElementById('queue-count-label'),
  queueList: document.getElementById('queue-list'),

  composerForm: document.getElementById('composer-form'),
  messageInput: document.getElementById('message-input'),
  sendBtn: document.getElementById('send-btn'),
  usageBar: document.getElementById('usage-bar'),
  usageHourlyMetric: document.getElementById('usage-hourly-metric'),
  usageHourlyLabel: document.getElementById('usage-hourly-label'),
  usageHourlyValue: document.getElementById('usage-hourly-value'),
  usageHourlyFill: document.getElementById('usage-hourly-fill'),
  usageHourlyReset: document.getElementById('usage-hourly-reset'),
  usageWeeklyMetric: document.getElementById('usage-weekly-metric'),
  usageWeeklyLabel: document.getElementById('usage-weekly-label'),
  usageWeeklyValue: document.getElementById('usage-weekly-value'),
  usageWeeklyFill: document.getElementById('usage-weekly-fill'),
  usageWeeklyReset: document.getElementById('usage-weekly-reset'),
  usageRefreshBtn: document.getElementById('usage-refresh-btn'),

  modelPickerBtn: document.getElementById('model-picker-btn'),
  currentModelLabel: document.getElementById('current-model-label'),
  modelModal: document.getElementById('model-modal'),
  modelModalClose: document.getElementById('model-modal-close'),
  modelLoading: document.getElementById('model-loading'),
  modelList: document.getElementById('model-list'),
  workspaceModal: document.getElementById('workspace-modal'),
  workspaceModalClose: document.getElementById('workspace-modal-close'),
  workspaceRootLabel: document.getElementById('workspace-root-label'),
  workspaceRootEditBtn: document.getElementById('workspace-root-edit-btn'),
  workspaceRootCurrent: document.getElementById('workspace-root-current'),
  workspaceRootForm: document.getElementById('workspace-root-form'),
  workspaceRootInput: document.getElementById('workspace-root-input'),
  workspaceRootResetBtn: document.getElementById('workspace-root-reset-btn'),
  workspaceRootCancelBtn: document.getElementById('workspace-root-cancel-btn'),
  workspaceRootSaveBtn: document.getElementById('workspace-root-save-btn'),
  unsavedConfirmModal: document.getElementById('unsaved-confirm-modal'),
  unsavedConfirmTitle: document.getElementById('unsaved-confirm-title'),
  unsavedConfirmMessage: document.getElementById('unsaved-confirm-message'),
  unsavedConfirmDetail: document.getElementById('unsaved-confirm-detail'),
  unsavedConfirmTarget: document.getElementById('unsaved-confirm-target'),
  unsavedConfirmFilesBox: document.getElementById('unsaved-confirm-files-box'),
  unsavedConfirmFiles: document.getElementById('unsaved-confirm-files'),
  unsavedSaveBtn: document.getElementById('unsaved-save-btn'),
  unsavedDiscardBtn: document.getElementById('unsaved-discard-btn'),
  unsavedCancelBtn: document.getElementById('unsaved-cancel-btn'),
  workspaceCreateForm: document.getElementById('workspace-create-form'),
  workspaceNewName: document.getElementById('workspace-new-name'),
  workspaceCreateBtn: document.getElementById('workspace-create-btn'),
  workspaceSearchInput: document.getElementById('workspace-search-input'),
  workspaceLoading: document.getElementById('workspace-loading'),
  workspaceList: document.getElementById('workspace-list'),
  wsTabFiles: document.getElementById('ws-tab-files'),
  wsTabFolders: document.getElementById('ws-tab-folders'),
  wsPanelFiles: document.getElementById('ws-panel-files'),
  wsPanelFolders: document.getElementById('ws-panel-folders'),
  fileBrowserView: document.getElementById('file-browser-view'),
  fileUpBtn: document.getElementById('file-up-btn'),
  fileCurrentPath: document.getElementById('file-current-path'),
  fileNewBtn: document.getElementById('file-new-btn'),
  fileCreateForm: document.getElementById('file-create-form'),
  fileNewName: document.getElementById('file-new-name'),
  fileCreateSubmit: document.getElementById('file-create-submit'),
  fileCreateCancel: document.getElementById('file-create-cancel'),
  fileRefreshBtn: document.getElementById('file-refresh-btn'),
  fileSearchInput: document.getElementById('file-search-input'),
  fileLoading: document.getElementById('file-loading'),
  fileList: document.getElementById('file-list'),
  fileViewerView: document.getElementById('file-viewer-view'),
  fileBackBtn: document.getElementById('file-back-btn'),
  fileViewerPath: document.getElementById('file-viewer-path'),
  fileViewerStats: document.getElementById('file-viewer-stats'),
  fileEditBtn: document.getElementById('file-edit-btn'),
  fileCopyBtn: document.getElementById('file-copy-btn'),
  fileViewerNotice: document.getElementById('file-viewer-notice'),
  fileViewerLoading: document.getElementById('file-viewer-loading'),
  fileViewerCode: document.getElementById('file-viewer-code'),
  fileEditorWrap: document.getElementById('file-editor-wrap'),
  fileEditorTextarea: document.getElementById('file-editor-textarea'),
  fileEditCancelBtn: document.getElementById('file-edit-cancel-btn'),
  fileSaveBtn: document.getElementById('file-save-btn'),
  conversationModal: document.getElementById('conversation-modal'),
  conversationModalClose: document.getElementById('conversation-modal-close'),
  newConversationBtn: document.getElementById('new-conversation-btn'),
  conversationLoading: document.getElementById('conversation-loading'),
  conversationList: document.getElementById('conversation-list'),
  psModal: document.getElementById('ps-modal'),
  psModalClose: document.getElementById('ps-modal-close'),
  psBody: document.getElementById('ps-body'),
  psTargetPath: document.getElementById('ps-target-path'),
  psCommandInput: document.getElementById('ps-command-input'),
  psDetachedCheckbox: document.getElementById('ps-detached-checkbox'),
  psConfirmModal: document.getElementById('ps-confirm-modal'),
  psConfirmDir: document.getElementById('ps-confirm-dir'),
  psConfirmMode: document.getElementById('ps-confirm-mode'),
  psConfirmCmd: document.getElementById('ps-confirm-cmd'),
  psConfirmBackBtn: document.getElementById('ps-confirm-back-btn'),
  psConfirmRunBtn: document.getElementById('ps-confirm-run-btn'),
  psCancelBtn: document.getElementById('ps-cancel-btn'),
  psReviewBtn: document.getElementById('ps-review-btn'),
  psResultCard: document.getElementById('ps-result-card'),
  psProgressDot: document.getElementById('ps-progress-dot'),
  psProgressLabel: document.getElementById('ps-progress-label'),
  psProgressElapsed: document.getElementById('ps-progress-elapsed'),
  psProgressBar: document.getElementById('ps-progress-bar'),
  psOutputCopyBtn: document.getElementById('ps-output-copy-btn'),
  psOutput: document.getElementById('ps-output'),
  toast: document.getElementById('toast'),
};

const appState = {
  authenticated: false,
  bridgeRoot: '',
  viewMode: 'structured', // 'structured' | 'snapshot'
  cdpStatus: { state: 'disconnected', lastError: null, targetTitle: null },
  bridgeState: {
    hasContainer: false,
    hasInput: false,
    currentModel: null,
    currentWorkspace: null,
    usage: null,
    promptQueue: [],
    isGenerating: false,
    actions: [],
    messages: [],
    snapshotHtml: '',
  },
  workspaceData: {
    root: 'C:\\',
    defaultRoot: 'C:\\',
    currentWorkspace: null,
    folders: [],
  },
  pendingFolderSwitch: null,
  fileBrowser: {
    activeTab: 'files', // 'files' | 'folders'
    currentPath: '',
    parentPath: null,
    entries: [],
    viewingFile: null,
    editing: false,
    saving: false,
  },
  ws: null,
  wsReconnectDelay: 1000,
  wsReconnectTimer: null,
  sending: false,
  usageLoading: false,
  usageAutoFetched: false,
  notifyEnabled: false,
  prevGenerating: false,
  prevApprovalSig: '',
  activePsRunId: null,
  psElapsedTimer: null,
  psStartedAt: 0,
  psStreamBuffer: '',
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


function loadNotifyPreference() {
  try {
    appState.notifyEnabled = localStorage.getItem('ag_notify_enabled') === '1';
  } catch {
    appState.notifyEnabled = false;
  }
  renderNotifyButton();
}

function renderNotifyButton() {
  el.notifyToggleBtn.classList.toggle('active', appState.notifyEnabled);
  el.notifyToggleBtn.textContent = appState.notifyEnabled ? '通知 ON' : '通知 OFF';
}

function fireUserNotification(title, body, vibratePattern) {
  if (!appState.notifyEnabled) return;
  try {
    if (navigator.vibrate) {
      navigator.vibrate(vibratePattern);
    }
  } catch {}
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/icon.svg', tag: 'ag-bridge-alert' });
    }
  } catch {}
}

function checkStateNotifications(nextState) {
  const isGen = Boolean(nextState?.isGenerating);
  const actions = Array.isArray(nextState?.actions) ? nextState.actions : [];
  const approvalActions = actions.filter((a) => a.category === 'approve' || a.category === 'reject');
  const approvalSig = approvalActions.map((a) => a.label).join('|');

  if (approvalSig && approvalSig !== appState.prevApprovalSig) {
    fireUserNotification(
      'Antigravity: 承認待ち',
      `操作が必要です: ${approvalActions.map((a) => localizeActionLabel(a.label)).join(' / ')}`,
      [120, 60, 120]
    );
  } else if (appState.prevGenerating && !isGen && approvalActions.length === 0) {
    fireUserNotification('Antigravity: 応答完了', 'プロンプトの処理が完了しました。', 100);
  }

  appState.prevGenerating = isGen;
  appState.prevApprovalSig = approvalSig;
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
      ? 'Model'
      : '未接続';
  el.modelPickerBtn.title = modelName || 'AIモデル選択';
  el.modelPickerBtn.disabled = !connected;
}


function formatResetText(raw) {
  if (!raw) return '';
  return String(raw)
    .replace(/^resets?\s+in\s+/i, '回復まで ')
    .replace(/^resets?\s+/i, '回復: ')
    .replace(/(\d+)\s*d/gi, '$1日')
    .replace(/(\d+)\s*h/gi, '$1時間')
    .replace(/(\d+)\s*m/gi, '$1分')
    .trim();
}

function getUsageLevelClass(percent, mode) {
  if (typeof percent !== 'number' || !Number.isFinite(percent)) return '';
  const remaining = mode === 'used' ? 100 - percent : percent;
  if (remaining >= 50) return 'level-good';
  if (remaining >= 20) return 'level-warn';
  return 'level-low';
}

function applyUsageMetric({ labelEl, valueEl, fillEl, resetEl, metricEl }, defaultLabel, item, fallbackPct) {
  const pct = typeof item?.percent === 'number' ? item.percent : typeof fallbackPct === 'number' ? fallbackPct : null;
  const mode = item?.mode || 'remaining';
  const resetText = formatResetText(item?.resetText || '');

  labelEl.textContent = mode === 'used' ? `${defaultLabel}(使用)` : `${defaultLabel}(残)`;

  if (pct === null) {
    valueEl.textContent = '--%';
    valueEl.className = 'usage-value';
    fillEl.style.width = '0%';
    fillEl.className = 'usage-fill';
    resetEl.hidden = true;
    resetEl.textContent = '';
    metricEl.title = `Gemini ${defaultLabel}: 未取得`;
    return;
  }

  const levelClass = getUsageLevelClass(pct, mode);
  valueEl.textContent = `${pct}%`;
  valueEl.className = `usage-value ${levelClass}`;
  fillEl.style.width = `${pct}%`;
  fillEl.className = `usage-fill ${levelClass}`;

  if (resetText) {
    resetEl.textContent = resetText;
    resetEl.hidden = false;
  } else {
    resetEl.textContent = '';
    resetEl.hidden = true;
  }

  metricEl.title = `Gemini ${defaultLabel}: ${pct}%${mode === 'used' ? ' 使用済み' : ' 残り'}${resetText ? ` (${resetText})` : ''}`;
}

function renderUsage() {
  const connected = appState.cdpStatus?.state === 'connected';
  const usage = appState.bridgeState?.usage || null;

  applyUsageMetric(
    {
      labelEl: el.usageHourlyLabel,
      valueEl: el.usageHourlyValue,
      fillEl: el.usageHourlyFill,
      resetEl: el.usageHourlyReset,
      metricEl: el.usageHourlyMetric,
    },
    '5時間枠',
    usage?.hourly || null,
    usage?.hourlyPercent
  );

  applyUsageMetric(
    {
      labelEl: el.usageWeeklyLabel,
      valueEl: el.usageWeeklyValue,
      fillEl: el.usageWeeklyFill,
      resetEl: el.usageWeeklyReset,
      metricEl: el.usageWeeklyMetric,
    },
    '週次枠',
    usage?.weekly || null,
    usage?.weeklyPercent
  );

  el.usageRefreshBtn.disabled = !connected || appState.usageLoading;
  el.usageRefreshBtn.textContent = appState.usageLoading ? '取得中' : '更新';
}

async function refreshUsage({ force = false, silent = false } = {}) {
  if (appState.usageLoading || appState.cdpStatus?.state !== 'connected') return;
  appState.usageLoading = true;
  renderUsage();
  try {
    const endpoint = force ? '/api/usage/refresh' : '/api/usage';
    const data = await apiFetch(endpoint, force ? { method: 'POST' } : {});
    appState.bridgeState = {
      ...appState.bridgeState,
      usage: data,
    };
    appState.usageAutoFetched = true;
    renderUsage();
    if (!silent) {
      if (data.available) {
        const h = typeof data.hourlyPercent === 'number' ? `${data.hourlyPercent}%` : '--%';
        const w = typeof data.weeklyPercent === 'number' ? `${data.weeklyPercent}%` : '--%';
        showToast(`Gemini 制限を更新: 5時間 ${h} / 週 ${w}`);
      } else {
        showToast('Gemini 使用制限の数値が見つかりませんでした');
      }
    }
  } catch (err) {
    if (!silent) {
      showToast(`使用制限取得失敗: ${err.message}`);
    }
  } finally {
    appState.usageLoading = false;
    renderUsage();
  }
}

function maybeAutoFetchUsage() {
  if (
    !appState.usageAutoFetched &&
    !appState.usageLoading &&
    appState.cdpStatus?.state === 'connected' &&
    !appState.bridgeState?.isGenerating &&
    !appState.bridgeState?.usage
  ) {
    appState.usageAutoFetched = true;
    refreshUsage({ force: false, silent: true });
  }
}


const FORCE_ARROW_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>';

const TRASH_ICON_SVG =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>';

function renderQueue() {
  const queue = Array.isArray(appState.bridgeState?.promptQueue) ? appState.bridgeState.promptQueue : [];
  const isGenerating = Boolean(appState.bridgeState?.isGenerating);

  el.messageInput.placeholder = isGenerating
    ? '思考中... 送信すると順番待ちに追加されます'
    : 'IDE へ指示を送信...';
  el.sendBtn.textContent = isGenerating || queue.length > 0 ? '予約' : '送信';

  el.queueList.innerHTML = '';
  if (queue.length === 0) {
    el.queueBar.hidden = true;
    return;
  }

  el.queueBar.hidden = false;
  el.queueCountLabel.textContent = `順番待ち (${queue.length}件)`;

  queue.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'queue-item';

    const badge = document.createElement('span');
    badge.className = 'queue-item-index';
    badge.textContent = String(idx + 1);

    const textEl = document.createElement('span');
    textEl.className = 'queue-item-text';
    textEl.textContent = item.text;
    textEl.title = item.text;

    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'queue-item-actions';

    const forceBtn = document.createElement('button');
    forceBtn.type = 'button';
    forceBtn.className = 'queue-icon-btn force-btn';
    forceBtn.title = '今すぐ強制実行';
    forceBtn.setAttribute('aria-label', '今すぐ強制実行');
    forceBtn.innerHTML = FORCE_ARROW_SVG;

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'queue-icon-btn delete-btn';
    delBtn.title = '順番待ちから削除';
    delBtn.setAttribute('aria-label', '順番待ちから削除');
    delBtn.innerHTML = TRASH_ICON_SVG;

    forceBtn.addEventListener('click', async () => {
      forceBtn.disabled = true;
      delBtn.disabled = true;
      try {
        await apiFetch(`/api/queue/${encodeURIComponent(item.id)}/force`, { method: 'POST' });
        showToast('プロンプトを強制実行しました');
      } catch (err) {
        showToast(`強制実行失敗: ${err.message}`);
        forceBtn.disabled = false;
        delBtn.disabled = false;
      }
    });

    delBtn.addEventListener('click', async () => {
      forceBtn.disabled = true;
      delBtn.disabled = true;
      try {
        await apiFetch(`/api/queue/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
        showToast('順番待ちから削除しました');
      } catch (err) {
        showToast(`削除失敗: ${err.message}`);
        forceBtn.disabled = false;
        delBtn.disabled = false;
      }
    });

    actionsWrap.appendChild(forceBtn);
    actionsWrap.appendChild(delBtn);

    row.appendChild(badge);
    row.appendChild(textEl);
    row.appendChild(actionsWrap);
    el.queueList.appendChild(row);
  });
}

function renderAll() {
  renderStatus();
  renderUsage();
  renderModelBar();
  renderMessages();
  renderActions();
  renderQueue();
  maybeAutoFetchUsage();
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
        renderUsage();
        renderModelBar();
        renderMessages();
        maybeAutoFetchUsage();
      } else if (msg.type === 'state') {
        checkStateNotifications(msg.data);
        appState.bridgeState = msg.data;
        renderStatus();
        renderUsage();
        renderModelBar();
        renderMessages();
        renderActions();
        renderQueue();
        maybeAutoFetchUsage();
      } else if (msg.type === 'ps_progress') {
        handlePsProgressEvent(msg.data);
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

async function switchToChat({ skipAutoLaunch = false } = {}) {
  appState.authenticated = true;
  el.loginView.hidden = true;
  el.chatView.hidden = false;
  try {
    const initial = await apiFetch('/api/state');
    if (initial.status) appState.cdpStatus = initial.status;
    if (initial.state) appState.bridgeState = initial.state;
    if (initial.bridgeRoot) appState.bridgeRoot = initial.bridgeRoot;
    renderAll();
    scrollToBottom(false);
    if (!skipAutoLaunch && appState.cdpStatus?.state === 'disconnected') {
      apiFetch('/api/ide/launch', { method: 'POST' })
        .then((res) => {
          if (res?.launched) {
            showToast('Antigravity IDE を自動起動しました（数秒で接続されます）', 4000);
          }
        })
        .catch(() => {});
    }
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
    const loginRes = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password: el.passwordInput.value }),
    });
    el.passwordInput.value = '';
    await switchToChat({ skipAutoLaunch: true });
    if (loginRes?.ideAutoLaunch?.launched) {
      showToast('Antigravity IDE を自動起動しました（数秒で接続されます）', 4000);
    }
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

el.notifyToggleBtn.addEventListener('click', async () => {
  if (!appState.notifyEnabled) {
    if ('Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {}
    }
    appState.notifyEnabled = true;
    showToast('承認待ち・応答完了の通知を ON にしました');
  } else {
    appState.notifyEnabled = false;
    showToast('通知を OFF にしました');
  }
  try {
    localStorage.setItem('ag_notify_enabled', appState.notifyEnabled ? '1' : '0');
  } catch {}
  renderNotifyButton();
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
    const res = await apiFetch('/api/message', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    if (res && res.queued) {
      showToast(`順番待ちに追加しました (${res.queueLength || 1}件目)`);
    } else {
      scrollToBottom(true);
    }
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

el.usageRefreshBtn.addEventListener('click', () => {
  refreshUsage({ force: true, silent: false });
});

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
      await requestWorkspaceSwitch('open', folder.name);
    });

    el.workspaceList.appendChild(btn);
  }
}

function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function switchWorkspaceTab(tab) {
  appState.fileBrowser.activeTab = tab;
  const isFiles = tab === 'files';
  el.wsTabFiles.classList.toggle('active', isFiles);
  el.wsTabFiles.setAttribute('aria-selected', String(isFiles));
  el.wsTabFolders.classList.toggle('active', !isFiles);
  el.wsTabFolders.setAttribute('aria-selected', String(!isFiles));
  el.wsPanelFiles.hidden = !isFiles;
  el.wsPanelFolders.hidden = isFiles;

  if (isFiles) {
    el.workspaceRootLabel.textContent =
      appState.bridgeState?.currentWorkspace
        ? `対象: ${appState.bridgeState.currentWorkspace}`
        : 'IDE で開発フォルダを開いていません';
  } else {
    el.workspaceRootLabel.textContent = `ルート: ${appState.workspaceData.root || ''}`;
  }
}

function renderFileViewerLines(content) {
  el.fileViewerCode.innerHTML = '';
  const lines = String(content || '').split(/\r?\n/);
  const frag = document.createDocumentFragment();
  for (let i = 0; i < lines.length; i++) {
    const row = document.createElement('div');
    row.className = 'code-line';

    const num = document.createElement('span');
    num.className = 'code-line-num';
    num.textContent = String(i + 1);

    const text = document.createElement('span');
    text.className = 'code-line-text';
    text.textContent = lines[i] === '' ? ' ' : lines[i];

    row.appendChild(num);
    row.appendChild(text);
    frag.appendChild(row);
  }
  el.fileViewerCode.appendChild(frag);
}

function setFileEditMode(editing) {
  appState.fileBrowser.editing = editing;
  el.fileViewerCode.hidden = editing;
  el.fileEditorWrap.hidden = !editing;
  el.fileEditBtn.hidden = editing;
  if (editing && appState.fileBrowser.viewingFile) {
    el.fileEditorTextarea.value = appState.fileBrowser.viewingFile.content || '';
    el.fileEditorTextarea.focus();
  }
}

function showFileBrowserList() {
  if (
    appState.fileBrowser.editing &&
    appState.fileBrowser.viewingFile &&
    el.fileEditorTextarea.value !== (appState.fileBrowser.viewingFile.content || '')
  ) {
    if (!window.confirm('未保存の変更があります。破棄して一覧に戻りますか？')) {
      return;
    }
  }
  appState.fileBrowser.editing = false;
  appState.fileBrowser.viewingFile = null;
  el.fileEditorWrap.hidden = true;
  el.fileViewerCode.hidden = false;
  el.fileEditBtn.hidden = false;
  el.fileViewerView.hidden = true;
  el.fileBrowserView.hidden = false;
}

function renderFileList() {
  const q = (el.fileSearchInput.value || '').trim().toLowerCase();
  const entries = Array.isArray(appState.fileBrowser.entries) ? appState.fileBrowser.entries : [];
  const filtered = q ? entries.filter((e) => e.name.toLowerCase().includes(q)) : entries;

  el.fileCurrentPath.textContent = appState.fileBrowser.currentPath
    ? `/${appState.fileBrowser.currentPath}`
    : '/ (ルート)';
  el.fileUpBtn.disabled = appState.fileBrowser.parentPath === null;

  el.fileList.innerHTML = '';
  if (filtered.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'model-loading';
    empty.textContent = q ? '一致するファイルがありません。' : 'ファイルが見つかりません。';
    el.fileList.appendChild(empty);
    return;
  }

  for (const entry of filtered) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'file-entry-btn';

    const icon = document.createElement('span');
    icon.className = 'file-entry-icon';
    icon.textContent = entry.type === 'dir' ? '📁' : '📄';

    const name = document.createElement('span');
    name.className = 'file-entry-name';
    name.textContent = entry.name;

    const meta = document.createElement('span');
    meta.className = 'file-entry-meta';
    meta.textContent = entry.type === 'dir' ? '›' : formatFileSize(entry.size);

    btn.appendChild(icon);
    btn.appendChild(name);
    btn.appendChild(meta);

    btn.addEventListener('click', () => {
      if (entry.type === 'dir') {
        loadWorkspaceFiles(entry.path);
      } else {
        openWorkspaceFileViewer(entry.path);
      }
    });

    el.fileList.appendChild(btn);
  }
}

async function loadWorkspaceFiles(relPath = '') {
  showFileBrowserList();
  el.fileLoading.hidden = false;
  el.fileList.innerHTML = '';
  el.fileSearchInput.value = '';

  if (!appState.bridgeState?.currentWorkspace) {
    el.fileLoading.hidden = true;
    const empty = document.createElement('p');
    empty.className = 'model-loading';
    empty.textContent = 'IDE で開いている開発フォルダが未取得です。「フォルダ切替 / 作成」から開くか IDE に接続してください。';
    el.fileList.appendChild(empty);
    return;
  }

  try {
    const qs = relPath ? `?path=${encodeURIComponent(relPath)}` : '';
    const data = await apiFetch(`/api/workspaces/files${qs}`);
    appState.fileBrowser.currentPath = data.currentPath || '';
    appState.fileBrowser.parentPath = data.parentPath;
    appState.fileBrowser.entries = Array.isArray(data.entries) ? data.entries : [];
    el.fileLoading.hidden = true;
    renderFileList();
  } catch (err) {
    el.fileLoading.hidden = true;
    const msg = document.createElement('p');
    msg.className = 'model-loading';
    msg.textContent = `読み込み失敗: ${err.message}`;
    el.fileList.appendChild(msg);
  }
}

async function openWorkspaceFileViewer(relPath) {
  el.fileBrowserView.hidden = true;
  el.fileViewerView.hidden = false;
  el.fileViewerPath.textContent = relPath;
  el.fileViewerStats.textContent = '';
  el.fileViewerNotice.hidden = true;
  appState.fileBrowser.editing = false;
  el.fileEditorWrap.hidden = true;
  el.fileViewerCode.hidden = false;
  el.fileEditBtn.hidden = false;
  el.fileEditBtn.disabled = true;
  el.fileViewerCode.innerHTML = '';
  el.fileViewerLoading.hidden = false;
  el.fileCopyBtn.disabled = true;

  try {
    const data = await apiFetch(`/api/workspaces/file?path=${encodeURIComponent(relPath)}`);
    appState.fileBrowser.viewingFile = data;
    el.fileViewerLoading.hidden = true;
    el.fileViewerPath.textContent = data.path;
    el.fileViewerStats.textContent = data.isBinary
      ? `${formatFileSize(data.size)} · バイナリファイル`
      : `${formatFileSize(data.size)} · ${data.lineCount} 行`;

    if (data.isBinary) {
      el.fileViewerNotice.textContent = 'バイナリファイルのためテキスト表示・編集できません。';
      el.fileViewerNotice.hidden = false;
      return;
    }

    if (data.truncated) {
      el.fileViewerNotice.textContent = 'ファイルサイズが大きいため先頭 256 KB のみ表示しています（編集は無効）。';
      el.fileViewerNotice.hidden = false;
    } else {
      el.fileEditBtn.disabled = false;
    }

    el.fileCopyBtn.disabled = false;
    renderFileViewerLines(data.content || '');
  } catch (err) {
    el.fileViewerLoading.hidden = true;
    el.fileViewerNotice.textContent = `ファイル取得失敗: ${err.message}`;
    el.fileViewerNotice.hidden = false;
  }
}

function renderWorkspaceRootControls() {
  const root = appState.workspaceData.root || appState.workspaceData.defaultRoot || 'C:\\';
  const defRoot = appState.workspaceData.defaultRoot || 'C:\\';
  el.workspaceRootCurrent.textContent = root;
  el.workspaceRootCurrent.title = root;
  el.workspaceRootResetBtn.textContent = `初期値 (${defRoot})`;
  if (appState.fileBrowser.activeTab === 'folders') {
    el.workspaceRootLabel.textContent = `ルート: ${root}`;
  }
}

function setWorkspaceRootFormOpen(open) {
  el.workspaceRootForm.hidden = !open;
  el.workspaceRootEditBtn.textContent = open ? '閉じる' : '設定';
  if (open) {
    el.workspaceRootInput.value = appState.workspaceData.root || appState.workspaceData.defaultRoot || 'C:\\';
    el.workspaceRootInput.focus();
    el.workspaceRootInput.select();
  }
}

function hasUnsavedWebEditorChanges() {
  return Boolean(
    appState.fileBrowser.editing &&
      appState.fileBrowser.viewingFile &&
      el.fileEditorTextarea.value !== (appState.fileBrowser.viewingFile.content || '')
  );
}

function setWorkspaceButtonsDisabled(disabled) {
  el.workspaceList.querySelectorAll('button').forEach((b) => {
    b.disabled = disabled;
  });
  el.workspaceCreateBtn.disabled = disabled;
}

function setUnsavedModalBusy(busy) {
  el.unsavedSaveBtn.disabled = busy;
  el.unsavedDiscardBtn.disabled = busy;
  el.unsavedCancelBtn.disabled = busy;
}

function closeUnsavedConfirmModal() {
  appState.pendingFolderSwitch = null;
  el.unsavedConfirmModal.hidden = true;
  setUnsavedModalBusy(false);
}

function openUnsavedConfirmModal({ source, mode, folderName, message, detail, dirtyFiles = [] }) {
  appState.pendingFolderSwitch = { source, mode, folderName };
  el.unsavedConfirmTitle.textContent = '変更を保存しますか？';
  el.unsavedConfirmMessage.textContent =
    message || '未保存の変更があるため、フォルダを切り替えられません。切り替え前に保存しますか？';

  if (detail) {
    el.unsavedConfirmDetail.textContent = detail;
    el.unsavedConfirmDetail.hidden = false;
  } else {
    el.unsavedConfirmDetail.textContent = '';
    el.unsavedConfirmDetail.hidden = true;
  }

  el.unsavedConfirmTarget.textContent = folderName;

  el.unsavedConfirmFiles.innerHTML = '';
  const files = Array.isArray(dirtyFiles) ? dirtyFiles.filter(Boolean) : [];
  if (files.length > 0) {
    for (const f of files) {
      const li = document.createElement('li');
      li.textContent = f;
      el.unsavedConfirmFiles.appendChild(li);
    }
    el.unsavedConfirmFilesBox.hidden = false;
  } else {
    el.unsavedConfirmFilesBox.hidden = true;
  }

  setUnsavedModalBusy(false);
  el.unsavedConfirmModal.hidden = false;
  el.unsavedSaveBtn.focus();
}

function resetFileBrowserAfterSwitch() {
  appState.fileBrowser.entries = [];
  appState.fileBrowser.currentPath = '';
  appState.fileBrowser.parentPath = null;
  appState.fileBrowser.viewingFile = null;
  appState.fileBrowser.editing = false;
  el.fileEditorWrap.hidden = true;
  el.fileViewerCode.hidden = false;
  el.fileEditBtn.hidden = false;
  el.fileViewerView.hidden = true;
  el.fileBrowserView.hidden = false;
}

async function performWorkspaceSwitch(mode, name, unsavedAction = '') {
  setWorkspaceButtonsDisabled(true);
  try {
    const endpoint = mode === 'create' ? '/api/workspaces/create' : '/api/workspaces/open';
    const payload =
      mode === 'create'
        ? { name, openAfterCreate: true, ...(unsavedAction ? { unsavedAction } : {}) }
        : { name, ...(unsavedAction ? { unsavedAction } : {}) };

    const res = await apiFetch(endpoint, {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (res && res.needsSaveConfirmation) {
      setWorkspaceButtonsDisabled(false);
      openUnsavedConfirmModal({
        source: 'ide',
        mode,
        folderName: name,
        message: res.message,
        detail: res.detail,
        dirtyFiles: res.dirtyFiles || [],
      });
      return { blocked: true };
    }

    if (res && res.cancelled) {
      setWorkspaceButtonsDisabled(false);
      return { blocked: true, cancelled: true };
    }

    resetFileBrowserAfterSwitch();
    if (mode === 'create') {
      el.workspaceNewName.value = '';
      showToast(`作成して開きました: ${name}`, 3500);
    } else {
      showToast(`フォルダ切替: ${name}（数秒で反映されます）`, 3500);
    }
    closeWorkspaceModal();
    return { blocked: false };
  } catch (err) {
    showToast(`${mode === 'create' ? '作成' : '切替'}失敗: ${err.message}`);
    setWorkspaceButtonsDisabled(false);
    return { blocked: true, error: err };
  }
}

async function requestWorkspaceSwitch(mode, name) {
  if (hasUnsavedWebEditorChanges()) {
    const editingName = appState.fileBrowser.viewingFile?.path || appState.fileBrowser.viewingFile?.name || '編集中のファイル';
    openUnsavedConfirmModal({
      source: 'web_editor',
      mode,
      folderName: name,
      message: 'Web エディタで編集中のファイルに未保存の変更があります。フォルダを切り替える前に保存しますか？',
      detail: '保存しない場合、編集中の変更内容は破棄されます。',
      dirtyFiles: [editingName],
    });
    return;
  }
  await performWorkspaceSwitch(mode, name);
}

async function openWorkspaceModal() {
  el.workspaceModal.hidden = false;
  el.workspaceLoading.hidden = false;
  el.workspaceList.innerHTML = '';
  el.workspaceSearchInput.value = '';
  setWorkspaceRootFormOpen(false);

  const hasCurrentWs = Boolean(appState.bridgeState?.currentWorkspace);
  switchWorkspaceTab(hasCurrentWs ? 'files' : 'folders');

  if (hasCurrentWs) {
    loadWorkspaceFiles('');
  }

  try {
    const data = await apiFetch('/api/workspaces');
    appState.workspaceData = {
      root: data.root || data.defaultRoot || 'C:\\',
      defaultRoot: data.defaultRoot || 'C:\\',
      currentWorkspace: data.currentWorkspace || null,
      folders: Array.isArray(data.folders) ? data.folders : [],
    };
    renderWorkspaceRootControls();
    el.workspaceLoading.hidden = true;
    renderWorkspaceList();
  } catch (err) {
    el.workspaceLoading.hidden = true;
    renderWorkspaceRootControls();
    const empty = document.createElement('p');
    empty.className = 'model-loading';
    empty.textContent = `フォルダ一覧取得失敗: ${err.message}（「設定」からルートフォルダを変更してください）`;
    el.workspaceList.appendChild(empty);
    if (!hasCurrentWs) {
      setWorkspaceRootFormOpen(true);
    }
  }
}

el.workspaceBtn.addEventListener('click', openWorkspaceModal);
el.workspaceModalClose.addEventListener('click', closeWorkspaceModal);
el.workspaceModal.addEventListener('click', (e) => {
  if (e.target === el.workspaceModal) closeWorkspaceModal();
});
el.workspaceSearchInput.addEventListener('input', renderWorkspaceList);
el.wsTabFiles.addEventListener('click', () => {
  switchWorkspaceTab('files');
  if (appState.fileBrowser.entries.length === 0 && !appState.fileBrowser.viewingFile) {
    loadWorkspaceFiles(appState.fileBrowser.currentPath || '');
  }
});
el.wsTabFolders.addEventListener('click', () => switchWorkspaceTab('folders'));
el.fileUpBtn.addEventListener('click', () => {
  if (appState.fileBrowser.parentPath !== null) {
    loadWorkspaceFiles(appState.fileBrowser.parentPath);
  }
});
el.fileNewBtn.addEventListener('click', () => {
  if (!appState.bridgeState?.currentWorkspace) {
    showToast('IDE で開いている開発フォルダが未取得です');
    return;
  }
  el.fileCreateForm.hidden = !el.fileCreateForm.hidden;
  if (!el.fileCreateForm.hidden) {
    el.fileNewName.value = '';
    el.fileNewName.focus();
  }
});
el.fileCreateCancel.addEventListener('click', () => {
  el.fileCreateForm.hidden = true;
});
el.fileCreateForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fileName = el.fileNewName.value.trim();
  if (!fileName) return;
  const relPath = appState.fileBrowser.currentPath
    ? `${appState.fileBrowser.currentPath}/${fileName}`
    : fileName;
  el.fileCreateSubmit.disabled = true;
  try {
    const created = await apiFetch('/api/workspaces/file', {
      method: 'POST',
      body: JSON.stringify({ path: relPath, content: '' }),
    });
    el.fileCreateForm.hidden = true;
    el.fileNewName.value = '';
    showToast(`ファイルを作成しました: ${created.name}`);
    await loadWorkspaceFiles(appState.fileBrowser.currentPath || '');
    await openWorkspaceFileViewer(created.path);
    setFileEditMode(true);
  } catch (err) {
    showToast(`作成失敗: ${err.message}`);
  } finally {
    el.fileCreateSubmit.disabled = false;
  }
});
el.fileRefreshBtn.addEventListener('click', () => {
  loadWorkspaceFiles(appState.fileBrowser.currentPath || '');
});
el.fileSearchInput.addEventListener('input', renderFileList);
el.fileBackBtn.addEventListener('click', showFileBrowserList);
el.fileEditBtn.addEventListener('click', () => {
  if (!appState.fileBrowser.viewingFile || appState.fileBrowser.viewingFile.isBinary || appState.fileBrowser.viewingFile.truncated) {
    return;
  }
  setFileEditMode(true);
});
el.fileEditCancelBtn.addEventListener('click', () => {
  if (
    appState.fileBrowser.viewingFile &&
    el.fileEditorTextarea.value !== (appState.fileBrowser.viewingFile.content || '')
  ) {
    if (!window.confirm('未保存の変更を破棄しますか？')) return;
  }
  setFileEditMode(false);
});

async function saveEditedFile() {
  const file = appState.fileBrowser.viewingFile;
  if (!file || appState.fileBrowser.saving) return;
  const nextContent = el.fileEditorTextarea.value;
  appState.fileBrowser.saving = true;
  el.fileSaveBtn.disabled = true;
  el.fileSaveBtn.textContent = '保存中...';
  el.fileEditCancelBtn.disabled = true;
  try {
    const res = await apiFetch('/api/workspaces/file', {
      method: 'PUT',
      body: JSON.stringify({ path: file.path, content: nextContent }),
    });
    appState.fileBrowser.viewingFile = {
      ...file,
      content: nextContent,
      size: res.size,
      lineCount: res.lineCount,
      updatedAt: res.updatedAt,
    };
    el.fileViewerStats.textContent = `${formatFileSize(res.size)} · ${res.lineCount} 行`;
    renderFileViewerLines(nextContent);
    setFileEditMode(false);
    showToast(`保存しました: ${file.name}`);
  } catch (err) {
    showToast(`保存失敗: ${err.message}`);
  } finally {
    appState.fileBrowser.saving = false;
    el.fileSaveBtn.disabled = false;
    el.fileSaveBtn.textContent = '保存する';
    el.fileEditCancelBtn.disabled = false;
  }
}

el.fileSaveBtn.addEventListener('click', saveEditedFile);
el.fileEditorTextarea.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    saveEditedFile();
  } else if (e.key === 'Tab') {
    e.preventDefault();
    const start = el.fileEditorTextarea.selectionStart;
    const end = el.fileEditorTextarea.selectionEnd;
    const val = el.fileEditorTextarea.value;
    el.fileEditorTextarea.value = `${val.slice(0, start)}  ${val.slice(end)}`;
    el.fileEditorTextarea.selectionStart = el.fileEditorTextarea.selectionEnd = start + 2;
  }
});
el.fileCopyBtn.addEventListener('click', async () => {
  const content = appState.fileBrowser.viewingFile?.content;
  if (typeof content !== 'string') return;
  try {
    await navigator.clipboard.writeText(content);
    showToast('ファイル内容をコピーしました');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = content;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast('ファイル内容をコピーしました');
  }
});

el.workspaceRootEditBtn.addEventListener('click', () => {
  setWorkspaceRootFormOpen(el.workspaceRootForm.hidden);
});
el.workspaceRootCancelBtn.addEventListener('click', () => {
  setWorkspaceRootFormOpen(false);
});
el.workspaceRootResetBtn.addEventListener('click', () => {
  el.workspaceRootInput.value = appState.workspaceData.defaultRoot || 'C:\\';
  el.workspaceRootInput.focus();
});
el.workspaceRootForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const nextRoot = el.workspaceRootInput.value.trim();
  if (!nextRoot) return;
  el.workspaceRootSaveBtn.disabled = true;
  el.workspaceRootSaveBtn.textContent = '保存中...';
  try {
    const data = await apiFetch('/api/workspaces/root', {
      method: 'PUT',
      body: JSON.stringify({ root: nextRoot }),
    });
    appState.workspaceData = {
      root: data.root || nextRoot,
      defaultRoot: data.defaultRoot || 'C:\\',
      currentWorkspace: data.currentWorkspace || appState.workspaceData.currentWorkspace,
      folders: Array.isArray(data.folders) ? data.folders : [],
    };
    renderWorkspaceRootControls();
    renderWorkspaceList();
    setWorkspaceRootFormOpen(false);
    showToast(`ルートフォルダを設定しました: ${appState.workspaceData.root}`, 3200);
  } catch (err) {
    showToast(`ルート設定失敗: ${err.message}`);
  } finally {
    el.workspaceRootSaveBtn.disabled = false;
    el.workspaceRootSaveBtn.textContent = '保存';
  }
});

el.unsavedSaveBtn.addEventListener('click', async () => {
  const pending = appState.pendingFolderSwitch;
  if (!pending) return;
  setUnsavedModalBusy(true);
  if (pending.source === 'web_editor') {
    await saveEditedFile();
    if (hasUnsavedWebEditorChanges()) {
      setUnsavedModalBusy(false);
      return;
    }
    closeUnsavedConfirmModal();
    await performWorkspaceSwitch(pending.mode, pending.folderName);
  } else {
    closeUnsavedConfirmModal();
    await performWorkspaceSwitch(pending.mode, pending.folderName, 'save');
  }
});

el.unsavedDiscardBtn.addEventListener('click', async () => {
  const pending = appState.pendingFolderSwitch;
  if (!pending) return;
  setUnsavedModalBusy(true);
  if (pending.source === 'web_editor') {
    setFileEditMode(false);
    closeUnsavedConfirmModal();
    await performWorkspaceSwitch(pending.mode, pending.folderName);
  } else {
    closeUnsavedConfirmModal();
    await performWorkspaceSwitch(pending.mode, pending.folderName, 'discard');
  }
});

async function handleUnsavedCancel() {
  const pending = appState.pendingFolderSwitch;
  closeUnsavedConfirmModal();
  setWorkspaceButtonsDisabled(false);
  if (pending && pending.source === 'ide') {
    apiFetch('/api/workspaces/open', {
      method: 'POST',
      body: JSON.stringify({ name: pending.folderName, unsavedAction: 'cancel' }),
    }).catch(() => {});
  }
}

el.unsavedCancelBtn.addEventListener('click', handleUnsavedCancel);
el.unsavedConfirmModal.addEventListener('click', (e) => {
  if (e.target === el.unsavedConfirmModal) {
    handleUnsavedCancel();
  }
});

el.workspaceCreateForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = el.workspaceNewName.value.trim();
  if (!name) return;
  await requestWorkspaceSwitch('create', name);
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

// Arbitrary PowerShell command runner modal + centered confirmation dialog
function getSelectedPsTarget() {
  const checked = el.psModal.querySelector('input[name="ps-target"]:checked');
  return checked ? checked.value : 'workspace';
}

function setSelectedPsTarget(val) {
  const radio = el.psModal.querySelector(`input[name="ps-target"][value="${val}"]`);
  if (radio) radio.checked = true;
}

function getPsTargetLabel(target) {
  if (target === 'bridge') {
    return appState.bridgeRoot || 'ブリッジ本体フォルダ (antigravityAndroid)';
  }
  return appState.bridgeState?.currentWorkspace || '未取得（IDE 未接続時は「ブリッジ本体フォルダ」を選択）';
}

function updatePsTargetDisplay() {
  el.psTargetPath.textContent = getPsTargetLabel(getSelectedPsTarget());
}

function closePsConfirmModal() {
  el.psConfirmModal.hidden = true;
}

function closePsModal() {
  if (el.psConfirmRunBtn.dataset.running === 'true') return;
  closePsConfirmModal();
  el.psModal.hidden = true;
}

function stopPsElapsedTimer() {
  if (appState.psElapsedTimer) {
    clearInterval(appState.psElapsedTimer);
    appState.psElapsedTimer = null;
  }
}

function setPsProgressUi(stateKind, labelText, elapsedMs = null) {
  el.psResultCard.hidden = false;
  el.psResultCard.className = 'ps-result-card';
  el.psProgressLabel.textContent = labelText;
  const statusEl = el.psProgressLabel.parentElement;
  statusEl.className = 'ps-progress-status';
  el.psProgressBar.className = 'ps-progress-bar';

  if (stateKind === 'running') {
    el.psProgressDot.hidden = false;
    el.psProgressBar.classList.add('indeterminate');
  } else if (stateKind === 'success') {
    el.psProgressDot.hidden = true;
    el.psResultCard.classList.add('is-success');
    statusEl.classList.add('is-success');
    el.psProgressBar.classList.add('is-success');
  } else if (stateKind === 'error') {
    el.psProgressDot.hidden = true;
    el.psResultCard.classList.add('is-error');
    statusEl.classList.add('is-error');
    el.psProgressBar.classList.add('is-error');
  }

  if (typeof elapsedMs === 'number' && Number.isFinite(elapsedMs)) {
    el.psProgressElapsed.textContent = `${(elapsedMs / 1000).toFixed(1)}秒`;
  }
}

function handlePsProgressEvent(ev) {
  if (!ev || !appState.activePsRunId || ev.runId !== appState.activePsRunId) return;
  if (ev.phase === 'stdout' || ev.phase === 'stderr') {
    const chunk = String(ev.chunk || '');
    if (chunk) {
      appState.psStreamBuffer += chunk;
      el.psResultCard.hidden = false;
      el.psOutput.textContent = appState.psStreamBuffer;
      el.psOutput.scrollTop = el.psOutput.scrollHeight;
    }
    setPsProgressUi('running', ev.phase === 'stderr' ? '実行中（出力受信中）...' : '実行中...', ev.elapsedMs);
  } else if (ev.phase === 'done') {
    stopPsElapsedTimer();
    const ok = ev.exitCode === 0;
    setPsProgressUi(
      ok ? 'success' : 'error',
      ok ? `✓ 実行成功 (終了コード: ${ev.exitCode})` : `✕ 実行失敗 (終了コード: ${ev.exitCode})`,
      ev.elapsedMs
    );
  } else if (ev.phase === 'error') {
    stopPsElapsedTimer();
    setPsProgressUi('error', '✕ エラー終了', ev.elapsedMs);
  }
}

function openPsModal() {
  const hasWs = Boolean(appState.bridgeState?.currentWorkspace);
  setSelectedPsTarget(hasWs ? 'workspace' : 'bridge');
  updatePsTargetDisplay();
  closePsConfirmModal();
  stopPsElapsedTimer();
  appState.activePsRunId = null;
  appState.psStreamBuffer = '';
  el.psResultCard.hidden = true;
  el.psOutput.textContent = '';
  el.psConfirmRunBtn.disabled = false;
  el.psConfirmRunBtn.dataset.running = 'false';
  el.psConfirmRunBtn.textContent = '実行する';
  if (!el.psCommandInput.value.trim()) {
    el.psCommandInput.value = 'git pull origin main';
    el.psDetachedCheckbox.checked = false;
  }
  el.psModal.hidden = false;
  el.psCommandInput.focus();
}

el.psBtn.addEventListener('click', openPsModal);
el.psModalClose.addEventListener('click', closePsModal);
el.psCancelBtn.addEventListener('click', closePsModal);
el.psModal.addEventListener('click', (e) => {
  if (e.target === el.psModal) closePsModal();
});

el.psConfirmModal.addEventListener('click', (e) => {
  if (e.target === el.psConfirmModal) closePsConfirmModal();
});
el.psConfirmBackBtn.addEventListener('click', closePsConfirmModal);

el.psModal.querySelectorAll('input[name="ps-target"]').forEach((r) => {
  r.addEventListener('change', () => {
    updatePsTargetDisplay();
  });
});

el.psModal.querySelectorAll('.ps-preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    el.psCommandInput.value = btn.dataset.cmd || '';
    el.psDetachedCheckbox.checked = btn.dataset.detached === 'true';
    if (btn.dataset.target) {
      setSelectedPsTarget(btn.dataset.target);
      updatePsTargetDisplay();
    }
    el.psCommandInput.focus();
  });
});

el.psCommandInput.addEventListener('input', () => {
  const val = el.psCommandInput.value || '';
  if (/restart-server\.ps1|stop-server\.ps1|start-server\.ps1|run-bridge-daemon\.ps1/i.test(val)) {
    el.psDetachedCheckbox.checked = true;
  }
});

el.psOutputCopyBtn.addEventListener('click', async () => {
  const txt = el.psOutput.textContent || '';
  if (!txt) return;
  try {
    await navigator.clipboard.writeText(txt);
    showToast('実行ログをコピーしました');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = txt;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast('実行ログをコピーしました');
  }
});

el.psReviewBtn.addEventListener('click', () => {
  const cmd = el.psCommandInput.value.trim();
  const target = getSelectedPsTarget();
  if (!cmd) {
    showToast('実行するコマンドを入力してください');
    el.psCommandInput.focus();
    return;
  }
  if (target === 'workspace' && !appState.bridgeState?.currentWorkspace) {
    showToast('IDE の開発フォルダが未取得です。「ブリッジ本体フォルダ」を選ぶか IDE に接続してください');
    return;
  }
  el.psConfirmDir.textContent = getPsTargetLabel(target);
  el.psConfirmMode.textContent = el.psDetachedCheckbox.checked
    ? 'バックグラウンド実行（サーバー再起動・常駐向け）'
    : '通常実行（リアルタイム出力表示）';
  el.psConfirmCmd.textContent = cmd;
  el.psConfirmModal.hidden = false;
  el.psConfirmRunBtn.focus();
});

el.psConfirmRunBtn.addEventListener('click', async () => {
  const command = el.psCommandInput.value.trim();
  const target = getSelectedPsTarget();
  const detached = el.psDetachedCheckbox.checked;
  if (!command) return;

  closePsConfirmModal();
  const runId = `ps-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  appState.activePsRunId = runId;
  appState.psStreamBuffer = '';
  appState.psStartedAt = Date.now();
  stopPsElapsedTimer();

  setPsProgressUi('running', detached ? 'バックグラウンド開始中...' : 'PowerShell 実行中...', 0);
  el.psOutput.textContent = 'PowerShell コマンドを実行しています...';
  el.psBody.scrollTo({ top: 0, behavior: 'smooth' });

  appState.psElapsedTimer = setInterval(() => {
    const ms = Date.now() - appState.psStartedAt;
    el.psProgressElapsed.textContent = `${(ms / 1000).toFixed(1)}秒`;
  }, 100);

  el.psConfirmRunBtn.disabled = true;
  el.psConfirmRunBtn.dataset.running = 'true';
  el.psReviewBtn.disabled = true;

  try {
    const res = await fetch('/api/workspaces/powershell', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command, target, detached, runId }),
    });
    if (res.status === 401) {
      stopPsElapsedTimer();
      el.psConfirmRunBtn.dataset.running = 'false';
      closePsModal();
      switchToLogin();
      return;
    }
    const data = await res.json().catch(() => null);
    const elapsedMs = typeof data?.elapsedMs === 'number' ? data.elapsedMs : Date.now() - appState.psStartedAt;
    stopPsElapsedTimer();
    const combinedOutput = [data?.stdout, data?.stderr, data?.error].filter(Boolean).join('\n').trim();
    if (res.ok && data?.ok) {
      setPsProgressUi(
        'success',
        detached ? '✓ バックグラウンド開始済み' : `✓ 実行成功 (終了コード: ${data?.exitCode ?? 0})`,
        elapsedMs
      );
      el.psOutput.textContent = combinedOutput || appState.psStreamBuffer || '(出力なし・正常終了)';
      showToast(detached ? 'バックグラウンドで実行を開始しました' : 'PowerShell コマンドが完了しました');
    } else {
      setPsProgressUi('error', `✕ 実行失敗 (終了コード: ${data?.exitCode ?? res.status})`, elapsedMs);
      el.psOutput.textContent = combinedOutput || appState.psStreamBuffer || `実行失敗 (HTTP ${res.status})`;
      showToast('PowerShell コマンドの実行に失敗しました');
    }
    el.psBody.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    const elapsedMs = Date.now() - appState.psStartedAt;
    stopPsElapsedTimer();
    if (detached) {
      setPsProgressUi('success', '✓ 再起動コマンド送信済み（再接続待ち）', elapsedMs);
      el.psOutput.textContent = 'サーバー再起動のため接続が一時切断されました。数秒後に自動で再接続されます。';
      showToast('再起動を実行しました（自動再接続します）');
    } else {
      setPsProgressUi('error', '✕ 通信エラー', elapsedMs);
      el.psOutput.textContent = err.message || '通信エラーが発生しました';
      showToast(`実行エラー: ${err.message}`);
    }
    el.psBody.scrollTo({ top: 0, behavior: 'smooth' });
  } finally {
    stopPsElapsedTimer();
    el.psConfirmRunBtn.disabled = false;
    el.psConfirmRunBtn.dataset.running = 'false';
    el.psReviewBtn.disabled = false;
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
  loadNotifyPreference();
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
