import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import WebSocket from 'ws';
import { createAppServer } from '../src/server.js';
import { createMockCdpServer } from './mock-cdp-server.js';

async function waitFor(predicate, timeoutMs = 4000, intervalMs = 50) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const val = await predicate();
    if (val) return val;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error('Timed out waiting for condition.');
}

test('bridge server integrates auth, CDP history sync, WS updates, message injection, and action clicks', async () => {
  const mockCdp = createMockCdpServer({ port: 0 });
  const cdpPort = await mockCdp.start();
  const tmpWsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-bridge-ws-'));
  fs.mkdirSync(path.join(tmpWsRoot, 'proj-a'));
  const openedCalls = [];
  const gitPullCalls = [];
  const psCalls = [];

  const appServer = createAppServer(
    {
      host: '127.0.0.1',
      port: 0,
      cdpHost: '127.0.0.1',
      cdpPort,
      password: 'TestBridgePassword!2026',
      pollIntervalMs: 100,
      sessionTtlMs: 60000,
      workspaceRoot: tmpWsRoot,
      targetUrlHints: ['workbench', 'antigravity'],
    },
    {
      workspaceManager: {
        openWorkspaceInIde: (root, name) => {
          openedCalls.push({ root, name });
          return { ok: true, name, path: path.join(root, name) };
        },
        gitPullWorkspace: async (wsPath) => {
          gitPullCalls.push(wsPath);
          return {
            ok: true,
            path: wsPath,
            command: 'git pull origin main',
            shell: 'powershell',
            exitCode: 0,
            stdout: 'Already up to date.',
            stderr: '',
          };
        },
        runPowerShellCommand: async (targetDir, command, opts = {}) => {
          psCalls.push({ targetDir, command, detached: Boolean(opts.detached) });
          if (typeof opts.onEvent === 'function') {
            opts.onEvent({ phase: 'start', elapsedMs: 1 });
            opts.onEvent({ phase: 'stdout', chunk: 'line-1\n', elapsedMs: 5 });
            opts.onEvent({ phase: 'done', exitCode: 0, elapsedMs: 10 });
          }
          return {
            ok: true,
            detached: Boolean(opts.detached),
            path: targetDir,
            command,
            shell: 'powershell',
            exitCode: 0,
            elapsedMs: 10,
            stdout: 'line-1',
            stderr: '',
          };
        },
        listWorkspaceFiles: (wsPath, relPath) => ({
          root: wsPath,
          currentPath: relPath || '',
          parentPath: relPath ? '' : null,
          entries: [
            { name: 'src', path: 'src', type: 'dir', size: 0, updatedAt: null },
            { name: 'README.md', path: 'README.md', type: 'file', size: 12, updatedAt: null },
          ],
        }),
        readWorkspaceFile: (_wsPath, relPath) => ({
          name: path.basename(relPath),
          path: relPath,
          size: 12,
          updatedAt: null,
          isBinary: false,
          truncated: false,
          lineCount: 2,
          content: 'hello\nworld',
        }),
        createWorkspaceFile: (_wsPath, relPath, content) => ({
          ok: true,
          name: path.basename(relPath),
          path: relPath,
          size: Buffer.byteLength(String(content || ''), 'utf8'),
          updatedAt: new Date().toISOString(),
          lineCount: content ? String(content).split(/\r?\n/).length : 0,
        }),
      },
    }
  );

  const addr = await appServer.start();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Unauthenticated requests must be rejected
    const unauthState = await fetch(`${baseUrl}/api/state`);
    assert.equal(unauthState.status, 401);

    // 2. Wrong password returns 401
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'wrong-password' }),
    });
    assert.equal(badLogin.status, 401);

    // 3. Correct password sets session cookie
    const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'TestBridgePassword!2026' }),
    });
    assert.equal(goodLogin.status, 200);
    const setCookie = goodLogin.headers.get('set-cookie');
    assert.ok(setCookie && setCookie.includes('ag_bridge_session='));
    const cookieHeader = setCookie.split(';')[0];

    // 4. WebSocket without auth fails with 401
    await assert.rejects(
      () =>
        new Promise((resolve, reject) => {
          const ws = new WebSocket(`ws://127.0.0.1:${addr.port}/ws`);
          ws.on('open', () => {
            ws.close();
            resolve();
          });
          ws.on('unexpected-response', (_req, res) => {
            reject(new Error(`WS_${res.statusCode}`));
          });
          ws.on('error', reject);
        }),
      /WS_401/
    );

    // 5. Authenticated WebSocket receives initial state & live updates
    const wsEvents = [];
    const ws = new WebSocket(`ws://127.0.0.1:${addr.port}/ws`, {
      headers: { Cookie: cookieHeader },
    });
    await new Promise((resolve, reject) => {
      ws.once('open', resolve);
      ws.once('error', reject);
    });
    ws.on('message', (raw) => {
      wsEvents.push(JSON.parse(String(raw)));
    });

    // Wait for initial connected state with seeded messages & actions
    const stateRes = await waitFor(async () => {
      const r = await fetch(`${baseUrl}/api/state`, { headers: { Cookie: cookieHeader } });
      const data = await r.json();
      if (data.status?.state === 'connected' && data.state?.messages?.length >= 2) {
        return data;
      }
      return null;
    });

    assert.equal(stateRes.status.state, 'connected');
    assert.ok(stateRes.status.targetUrl.includes('extensionView=true'));
    assert.equal(stateRes.state.currentModel, 'Orchestrator Gemini 4 Neon High');
    assert.equal(stateRes.state.messages[0].role, 'user');
    assert.equal(stateRes.state.messages[1].role, 'assistant');
    assert.ok(stateRes.state.actions.some((a) => a.category === 'approve' && a.label === 'Approve'));
    assert.ok(stateRes.state.actions.some((a) => a.category === 'reject' && a.label === 'Reject'));
    assert.ok(stateRes.state.actions.some((a) => a.category === 'stop' && a.label === 'Stop'));

    // 5.5. List models, multi-level Orchestrator submenu, effort levels & switch model + effort
    const modelsRes = await fetch(`${baseUrl}/api/models`, { headers: { Cookie: cookieHeader } });
    assert.equal(modelsRes.status, 200);
    const modelsData = await modelsRes.json();
    assert.equal(modelsData.currentModel, 'Orchestrator Gemini 4 Neon High');
    const orchRow = modelsData.items.find((i) => i.label === 'Orchestrator');
    assert.ok(orchRow && orchRow.selected && orchRow.hasSubmenu && orchRow.kind === 'orchestrator-group');
    const flashRow = modelsData.items.find((i) => i.label === 'Gemini 4 Flash');
    assert.ok(flashRow && flashRow.hasSubmenu);

    const orchModelsRes = await fetch(`${baseUrl}/api/models/submenu?path=Orchestrator`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(orchModelsRes.status, 200);
    const orchModelsData = await orchModelsRes.json();
    assert.equal(orchModelsData.kind, 'models');
    assert.ok(orchModelsData.items.some((m) => m.label === 'Gemini 4 Neon' && m.hasSubmenu));

    const orchEffortsRes = await fetch(
      `${baseUrl}/api/models/submenu?path=${encodeURIComponent('Orchestrator,Gemini 4 Neon')}`,
      { headers: { Cookie: cookieHeader } }
    );
    assert.equal(orchEffortsRes.status, 200);
    const orchEffortsData = await orchEffortsRes.json();
    assert.equal(orchEffortsData.kind, 'efforts');
    assert.ok(orchEffortsData.items.some((e) => e.label === 'Low'));
    assert.ok(orchEffortsData.items.some((e) => e.label === 'Medium'));
    assert.ok(orchEffortsData.items.some((e) => e.label === 'High'));

    const orchSwitchRes = await fetch(`${baseUrl}/api/model`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ path: ['Orchestrator', 'Gemini 4 Neon'], effort: 'Medium' }),
    });
    assert.equal(orchSwitchRes.status, 200);
    const orchSwitchData = await orchSwitchRes.json();
    assert.equal(orchSwitchData.currentModel, 'Orchestrator Gemini 4 Neon Medium');

    const effortsRes = await fetch(
      `${baseUrl}/api/models/efforts?index=${flashRow.index}&label=${encodeURIComponent(flashRow.label)}`,
      { headers: { Cookie: cookieHeader } }
    );
    assert.equal(effortsRes.status, 200);
    const effortsData = await effortsRes.json();
    assert.ok(effortsData.efforts.some((e) => e.label === 'Low'));
    assert.ok(effortsData.efforts.some((e) => e.label === 'Medium'));
    assert.ok(effortsData.efforts.some((e) => e.label === 'High'));

    const switchRes = await fetch(`${baseUrl}/api/model`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ index: flashRow.index, label: 'Gemini 4 Flash', effort: 'High' }),
    });
    assert.equal(switchRes.status, 200);
    const switchData = await switchRes.json();
    assert.equal(switchData.currentModel, 'Gemini 4 Flash High');

    // 5.6. Fetch Gemini hourly (5-hour) and weekly usage limits
    const usageRes = await fetch(`${baseUrl}/api/usage`, { headers: { Cookie: cookieHeader } });
    assert.equal(usageRes.status, 200);
    const usageData = await usageRes.json();
    assert.equal(usageData.available, true);
    assert.equal(usageData.hourlyPercent, 78);
    assert.equal(usageData.weeklyPercent, 64);
    assert.equal(usageData.hourly?.mode, 'remaining');
    assert.equal(usageData.weekly?.mode, 'remaining');

    const usageRefreshRes = await fetch(`${baseUrl}/api/usage/refresh`, {
      method: 'POST',
      headers: { Cookie: cookieHeader },
    });
    assert.equal(usageRefreshRes.status, 200);
    const usageRefreshData = await usageRefreshRes.json();
    assert.equal(usageRefreshData.hourlyPercent, 78);
    assert.equal(usageRefreshData.weeklyPercent, 64);

    // 6. Send message from mobile API -> reflected in mock IDE and pushed over WS
    const sendRes = await fetch(`${baseUrl}/api/message`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ text: 'スマホからビルドを実行して' }),
    });
    assert.equal(sendRes.status, 200);
    assert.deepEqual(mockCdp.getReceivedMessages(), ['スマホからビルドを実行して']);

    const afterSend = await waitFor(async () => {
      const r = await fetch(`${baseUrl}/api/state`, { headers: { Cookie: cookieHeader } });
      const data = await r.json();
      return data.state.messages.length >= 4 ? data : null;
    });
    assert.ok(
      afterSend.state.messages.some((m) => m.text.includes('スマホからビルドを実行して'))
    );
    assert.ok(wsEvents.some((ev) => ev.type === 'state' && ev.data.messages.length >= 4));

    // 7. Click Approve action -> reflected in mock IDE
    const approveAction = afterSend.state.actions.find((a) => a.label === 'Approve');
    assert.ok(approveAction);

    const actionRes = await fetch(`${baseUrl}/api/action`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ actionId: approveAction.id, label: approveAction.label }),
    });
    assert.equal(actionRes.status, 200);
    assert.deepEqual(mockCdp.getClickedActions(), ['Approve']);

    const afterApprove = await waitFor(async () => {
      const r = await fetch(`${baseUrl}/api/state`, { headers: { Cookie: cookieHeader } });
      const data = await r.json();
      return data.state.messages.some((m) => m.text.includes('承認されました')) ? data : null;
    });
    assert.equal(afterApprove.state.actions.length, 0);
    assert.equal(afterApprove.state.isGenerating, false);
    assert.equal(afterApprove.state.currentWorkspace, 'C:\\xampp\\htdocs\\antigravityanroid');

    // 7.5. Prompt queue while generating: enqueue, delete, force-run, and auto-dispatch
    mockCdp.setGenerating(true);
    await waitFor(async () => {
      const r = await fetch(`${baseUrl}/api/state`, { headers: { Cookie: cookieHeader } });
      const data = await r.json();
      return data.state?.isGenerating === true ? data : null;
    });

    const q1Res = await fetch(`${baseUrl}/api/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ text: 'キュー1番目の指示' }),
    });
    const q1Data = await q1Res.json();
    assert.equal(q1Data.queued, true);
    assert.equal(q1Data.queueLength, 1);

    const q2Res = await fetch(`${baseUrl}/api/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ text: 'キュー2番目の指示（削除対象）' }),
    });
    const q2Data = await q2Res.json();
    assert.equal(q2Data.queued, true);
    assert.equal(q2Data.queueLength, 2);

    const q3Res = await fetch(`${baseUrl}/api/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ text: 'キュー3番目の指示（強制実行対象）' }),
    });
    const q3Data = await q3Res.json();
    assert.equal(q3Data.queued, true);
    assert.equal(q3Data.queueLength, 3);

    // Delete 2nd queued prompt
    const delQRes = await fetch(`${baseUrl}/api/queue/${encodeURIComponent(q2Data.item.id)}`, {
      method: 'DELETE',
      headers: { Cookie: cookieHeader },
    });
    assert.equal(delQRes.status, 200);
    const delQData = await delQRes.json();
    assert.equal(delQData.queueLength, 2);

    // Force-run 3rd queued prompt (clicks Stop and submits immediately)
    const forceQRes = await fetch(`${baseUrl}/api/queue/${encodeURIComponent(q3Data.item.id)}/force`, {
      method: 'POST',
      headers: { Cookie: cookieHeader },
    });
    assert.equal(forceQRes.status, 200);
    const forceQData = await forceQRes.json();
    assert.equal(forceQData.forced, true);
    assert.ok(mockCdp.getReceivedMessages().includes('キュー3番目の指示（強制実行対象）'));

    // Finish generating & clear actions -> remaining 1st prompt auto-dispatches
    mockCdp.setGenerating(false);
    await waitFor(async () => {
      return mockCdp.getReceivedMessages().includes('キュー1番目の指示');
    }, 4000);
    assert.ok(!mockCdp.getReceivedMessages().includes('キュー2番目の指示（削除対象）'));

    // 8. Workspaces & conversations endpoints
    const wsListRes = await fetch(`${baseUrl}/api/workspaces`, { headers: { Cookie: cookieHeader } });
    assert.equal(wsListRes.status, 200);
    const wsListData = await wsListRes.json();
    assert.ok(wsListData.folders.some((f) => f.name === 'proj-a'));

    const wsCreateRes = await fetch(`${baseUrl}/api/workspaces/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ name: 'proj-b', openAfterCreate: true }),
    });
    assert.equal(wsCreateRes.status, 200);
    assert.equal(fs.existsSync(path.join(tmpWsRoot, 'proj-b')), true);
    assert.equal(openedCalls.at(-1)?.name, 'proj-b');

    const filesRes = await fetch(`${baseUrl}/api/workspaces/files`, { headers: { Cookie: cookieHeader } });
    assert.equal(filesRes.status, 200);
    const filesData = await filesRes.json();
    assert.equal(filesData.entries[0].name, 'src');
    assert.equal(filesData.entries[1].name, 'README.md');

    const fileReadRes = await fetch(`${baseUrl}/api/workspaces/file?path=README.md`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(fileReadRes.status, 200);
    const fileReadData = await fileReadRes.json();
    assert.equal(fileReadData.content, 'hello\nworld');
    assert.equal(fileReadData.lineCount, 2);

    const fileCreateRes = await fetch(`${baseUrl}/api/workspaces/file`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ path: 'new-memo.txt', content: 'hi' }),
    });
    assert.equal(fileCreateRes.status, 201);
    const fileCreateData = await fileCreateRes.json();
    assert.equal(fileCreateData.ok, true);
    assert.equal(fileCreateData.name, 'new-memo.txt');

    const gitPullRes = await fetch(`${baseUrl}/api/workspaces/git-pull`, {
      method: 'POST',
      headers: { Cookie: cookieHeader },
    });
    assert.equal(gitPullRes.status, 200);
    const gitPullData = await gitPullRes.json();
    assert.equal(gitPullData.ok, true);
    assert.equal(gitPullData.path, 'C:\\xampp\\htdocs\\antigravityanroid');
    assert.equal(gitPullData.stdout, 'Already up to date.');
    assert.deepEqual(gitPullCalls, ['C:\\xampp\\htdocs\\antigravityanroid']);

    const psRes = await fetch(`${baseUrl}/api/workspaces/powershell`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        command: 'git status',
        target: 'workspace',
        detached: false,
        runId: 'test-ps-run-1',
      }),
    });
    assert.equal(psRes.status, 200);
    const psData = await psRes.json();
    assert.equal(psData.ok, true);
    assert.equal(psData.stdout, 'line-1');
    assert.equal(psCalls.length, 1);
    assert.equal(psCalls[0].targetDir, 'C:\\xampp\\htdocs\\antigravityanroid');
    await waitFor(() =>
      wsEvents.some((ev) => ev.type === 'ps_progress' && ev.data?.runId === 'test-ps-run-1' && ev.data?.phase === 'done')
    );

    const convListRes = await fetch(`${baseUrl}/api/conversations`, { headers: { Cookie: cookieHeader } });
    assert.equal(convListRes.status, 200);
    const convListData = await convListRes.json();
    assert.equal(convListData.conversations.length, 2);
    assert.equal(convListData.conversations[0].id, 'mock-conv');
    assert.equal(convListData.conversations[0].active, true);

    const newConvRes = await fetch(`${baseUrl}/api/conversations/new`, {
      method: 'POST',
      headers: { Cookie: cookieHeader },
    });
    assert.equal(newConvRes.status, 200);
    assert.equal(mockCdp.getNewConversationCount(), 1);

    ws.close();
  } finally {
    await appServer.stop();
    await mockCdp.stop();
    fs.rmSync(tmpWsRoot, { recursive: true, force: true });
  }
});

test('bridge server automatically switches from workbench page to late-appearing chat iframe', async () => {
  const mockCdp = createMockCdpServer({ port: 0, delayChatIframe: true });
  const cdpPort = await mockCdp.start();

  const appServer = createAppServer({
    host: '127.0.0.1',
    port: 0,
    cdpHost: '127.0.0.1',
    cdpPort,
    password: 'TestBridgePassword!2026',
    pollIntervalMs: 100,
    sessionTtlMs: 60000,
    targetUrlHints: ['extensionView=true', 'hostVariant=antigravity', 'workbench'],
  });

  const addr = await appServer.start();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'TestBridgePassword!2026' }),
    });
    const cookieHeader = loginRes.headers.get('set-cookie').split(';')[0];

    // Wait until connected to the initial workbench page (no chat container yet)
    const initial = await waitFor(async () => {
      const r = await fetch(`${baseUrl}/api/state`, { headers: { Cookie: cookieHeader } });
      const data = await r.json();
      return data.status?.state === 'connected' ? data : null;
    });
    assert.equal(initial.state.hasContainer, false);
    assert.ok(initial.status.targetUrl.includes('workbench.html'));

    // Simulate the chat iframe appearing shortly after IDE startup
    mockCdp.enableChatIframe();

    const switched = await waitFor(async () => {
      const r = await fetch(`${baseUrl}/api/state`, { headers: { Cookie: cookieHeader } });
      const data = await r.json();
      return data.state?.hasContainer && data.state?.messages?.length >= 2 ? data : null;
    }, 5000);

    assert.ok(switched.status.targetUrl.includes('extensionView=true'));
    assert.equal(switched.state.currentModel, 'Orchestrator Gemini 4 Neon High');
  } finally {
    await appServer.stop();
    await mockCdp.stop();
  }
});

test('workspace root can be updated via API and folder switch prompts on IDE unsaved changes', async () => {
  const mockCdp = createMockCdpServer({ port: 0 });
  const cdpPort = await mockCdp.start();
  const tmpRootA = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-root-a-'));
  const tmpRootB = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-root-b-'));
  const tmpCfgDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-cfg-'));
  const cfgPath = path.join(tmpCfgDir, 'config.json');
  fs.writeFileSync(
    cfgPath,
    JSON.stringify({ password: 'TestBridgePassword!2026', workspaceRoot: tmpRootA }, null, 2),
    'utf8'
  );
  fs.mkdirSync(path.join(tmpRootA, 'alpha'));
  fs.mkdirSync(path.join(tmpRootB, 'beta'));

  const openedCalls = [];
  const resolveCalls = [];
  let simulatedDirtyFiles = ['app.js', 'styles.css'];

  const appServer = createAppServer(
    {
      host: '127.0.0.1',
      port: 0,
      cdpHost: '127.0.0.1',
      cdpPort,
      password: 'TestBridgePassword!2026',
      pollIntervalMs: 100,
      sessionTtlMs: 60000,
      workspaceRoot: tmpRootA,
      configPath: cfgPath,
      targetUrlHints: ['workbench', 'antigravity'],
    },
    {
      workspaceManager: {
        openWorkspaceInIde: (root, name) => {
          openedCalls.push({ root, name });
          return { ok: true, name, path: path.join(root, name) };
        },
      },
    }
  );

  // Stub workbench unsaved inspection/resolution on bridge
  appServer.bridge.checkWorkbenchUnsavedState = async () => ({
    connected: true,
    dirtyFiles: [...simulatedDirtyFiles],
    hasDialog: false,
    dialog: null,
  });
  appServer.bridge.resolveWorkbenchUnsavedState = async (action) => {
    resolveCalls.push(action);
    if (action === 'save' || action === 'discard') {
      simulatedDirtyFiles = [];
    }
    return {
      ok: true,
      action,
      remainingDirtyFiles: [...simulatedDirtyFiles],
      hasDialog: false,
      dialog: null,
    };
  };

  const addr = await appServer.start();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'TestBridgePassword!2026' }),
    });
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers.get('set-cookie').split(';')[0];

    await waitFor(async () => {
      const st = await (await fetch(`${baseUrl}/api/status`, { headers: { Cookie: cookie } })).json();
      return st.state === 'connected';
    });

    // 1. Update workspaceRoot via PUT /api/workspaces/root
    const putRoot = await fetch(`${baseUrl}/api/workspaces/root`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ root: tmpRootB }),
    });
    assert.equal(putRoot.status, 200);
    const putRootData = await putRoot.json();
    assert.equal(putRootData.ok, true);
    assert.equal(putRootData.root, path.resolve(tmpRootB));
    assert.equal(putRootData.defaultRoot, 'C:\\');
    assert.equal(putRootData.persisted, true);
    assert.ok(putRootData.folders.some((f) => f.name === 'beta'));

    const savedCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    assert.equal(savedCfg.workspaceRoot, path.resolve(tmpRootB));

    // 2. Switching folder while IDE has dirty files should ask for save confirmation instead of opening immediately
    const openFirst = await fetch(`${baseUrl}/api/workspaces/open`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ name: 'beta' }),
    });
    assert.equal(openFirst.status, 200);
    const openFirstData = await openFirst.json();
    assert.equal(openFirstData.ok, false);
    assert.equal(openFirstData.needsSaveConfirmation, true);
    assert.deepEqual(openFirstData.dirtyFiles, ['app.js', 'styles.css']);
    assert.equal(openedCalls.length, 0);

    // 3. Cancelling should not open the folder
    const cancelRes = await fetch(`${baseUrl}/api/workspaces/open`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ name: 'beta', unsavedAction: 'cancel' }),
    });
    const cancelData = await cancelRes.json();
    assert.equal(cancelData.cancelled, true);
    assert.equal(openedCalls.length, 0);

    // 4. Choosing "save" resolves dirty files and opens the target folder
    const saveRes = await fetch(`${baseUrl}/api/workspaces/open`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ name: 'beta', unsavedAction: 'save' }),
    });
    const saveData = await saveRes.json();
    assert.equal(saveData.ok, true);
    assert.equal(saveData.name, 'beta');
    assert.equal(openedCalls.length, 1);
    assert.equal(openedCalls[0].name, 'beta');
    assert.deepEqual(resolveCalls, ['cancel', 'save']);
  } finally {
    await appServer.stop();
    await mockCdp.stop();
    fs.rmSync(tmpRootA, { recursive: true, force: true });
    fs.rmSync(tmpRootB, { recursive: true, force: true });
    fs.rmSync(tmpCfgDir, { recursive: true, force: true });
  }
});

test('BridgeService.checkWorkbenchUnsavedState detects dirty files from workbench page title even across multiple pages', async () => {
  const { BridgeService } = await import('../src/bridge-service.js');
  const fakeCdp = {
    state: 'connected',
    targetInfo: { id: 'iframe-chat' },
    on() {},
    getStatus() { return { state: 'connected' }; },
    async listTargets() {
      return [
        { id: 'bg-page', type: 'page', title: 'Launchpad', url: 'vscode-file://vscode-app/launchpad.html', webSocketDebuggerUrl: 'ws://127.0.0.1:1/bad' },
        { id: 'wb-page', type: 'page', title: 'antigravityanroid - Antigravity IDE - test.xtx●', url: 'vscode-file://vscode-app/workbench.html', webSocketDebuggerUrl: 'ws://127.0.0.1:1/bad2' },
      ];
    },
  };
  const bridge = new BridgeService({ cdpHost: '127.0.0.1', cdpPort: 9000 }, { cdpClient: fakeCdp });
  bridge.withPageTarget = async () => null; // simulate DOM probe unreachable; title fallback must still catch it
  const res = await bridge.checkWorkbenchUnsavedState();
  assert.equal(res.connected, true);
  assert.deepEqual(res.dirtyFiles, ['test.xtx']);
  assert.equal(bridge.lastUnsavedWorkbenchTargetId, 'wb-page');
});

test('BridgeService auto-refreshes usage after AI response completion and on periodic interval', async () => {
  const { BridgeService } = await import('../src/bridge-service.js');
  let generating = true;
  let msgCount = 1;
  const fakeCdp = {
    state: 'connected',
    targetInfo: { id: 'iframe-chat' },
    on() {},
    close() {},
    getStatus() { return { state: 'connected' }; },
    async evaluate() {
      return {
        unchanged: false,
        version: msgCount,
        hasContainer: true,
        hasInput: true,
        isGenerating: generating,
        actions: [],
        messages: Array.from({ length: msgCount }, (_, i) => ({
          id: `m-${i}`,
          role: i % 2 === 0 ? 'user' : 'assistant',
          html: `<p>msg-${i}</p>`,
          text: `msg-${i}`,
        })),
        snapshotHtml: '',
      };
    },
  };

  const bridge = new BridgeService(
    { cdpHost: '127.0.0.1', cdpPort: 9000, pollIntervalMs: 5000, usageIntervalMs: 120 },
    { cdpClient: fakeCdp }
  );

  let usageCalls = 0;
  bridge.getUsage = async ({ force }) => {
    assert.equal(force, true);
    usageCalls += 1;
    const usage = { available: true, hourlyPercent: 90 - usageCalls, weeklyPercent: 74, fetchedAt: new Date().toISOString() };
    bridge.state = { ...bridge.state, usage };
    bridge.emit('state', bridge.state);
    return usage;
  };

  try {
    // 1. Poll while generating = true -> no usage refresh yet
    await bridge.poll(true);
    assert.equal(usageCalls, 0);

    // 2. AI finishes generating -> triggers scheduleUsageRefresh(800)
    generating = false;
    msgCount = 2;
    await bridge.poll(true);
    await waitFor(() => usageCalls >= 1, 2000);
    assert.ok(usageCalls >= 1);

    // 3. Periodic usage polling triggers additional refreshes automatically
    const beforePeriodic = usageCalls;
    bridge.startUsagePolling();
    await waitFor(() => usageCalls > beforePeriodic, 1500);
    assert.ok(usageCalls > beforePeriodic);
  } finally {
    bridge.stop();
  }
});
