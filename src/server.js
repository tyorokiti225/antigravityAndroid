import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { createAuthManager } from './auth.js';
import { BridgeService } from './bridge-service.js';
import { DEFAULT_WORKSPACE_ROOT, loadConfig, persistWorkspaceRoot } from './config.js';
import { createWorkspace, createWorkspaceFile, gitPullWorkspace, launchIdeWithCdp, listWorkspaceFiles, listWorkspaces, normalizeWorkspaceRoot, openWorkspaceInIde, readWorkspaceFile, runPowerShellCommand, writeWorkspaceFile } from './workspace-manager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const BRIDGE_ROOT_DIR = path.resolve(__dirname, '..');

/**
 * Create the Express + WebSocket bridge server.
 * @param {object} config
 * @param {{ bridgeService?: BridgeService, authManager?: ReturnType<typeof createAuthManager> }} [deps]
 */
export function createAppServer(config, deps = {}) {
  const app = express();
  const auth =
    deps.authManager ||
    createAuthManager({
      password: config.password,
      sessionTtlMs: config.sessionTtlMs,
    });
  const bridge = deps.bridgeService || new BridgeService(config);
  let workspaceRoot = config.workspaceRoot || DEFAULT_WORKSPACE_ROOT;
  const wsMgr = {
    normalizeWorkspaceRoot: deps.workspaceManager?.normalizeWorkspaceRoot || normalizeWorkspaceRoot,
    listWorkspaces: deps.workspaceManager?.listWorkspaces || listWorkspaces,
    createWorkspace: deps.workspaceManager?.createWorkspace || createWorkspace,
    openWorkspaceInIde: deps.workspaceManager?.openWorkspaceInIde || openWorkspaceInIde,
    gitPullWorkspace: deps.workspaceManager?.gitPullWorkspace || gitPullWorkspace,
    runPowerShellCommand: deps.workspaceManager?.runPowerShellCommand || runPowerShellCommand,
    listWorkspaceFiles: deps.workspaceManager?.listWorkspaceFiles || listWorkspaceFiles,
    readWorkspaceFile: deps.workspaceManager?.readWorkspaceFile || readWorkspaceFile,
    writeWorkspaceFile: deps.workspaceManager?.writeWorkspaceFile || writeWorkspaceFile,
    createWorkspaceFile: deps.workspaceManager?.createWorkspaceFile || createWorkspaceFile,
    launchIdeWithCdp: deps.workspaceManager?.launchIdeWithCdp || launchIdeWithCdp,
  };

  let lastAutoLaunchAt = 0;
  async function maybeAutoLaunchIde() {
    if (config.autoLaunchIde === false) {
      return { ok: true, launched: false, reason: 'disabled' };
    }
    if (bridge.getStatus().state === 'connected') {
      return { ok: true, launched: false, alreadyRunning: true };
    }
    if (Date.now() - lastAutoLaunchAt < 30_000) {
      return { ok: true, launched: false, reason: 'cooldown' };
    }
    try {
      const res = await wsMgr.launchIdeWithCdp({
        cdpHost: config.cdpHost,
        cdpPort: config.cdpPort,
      });
      if (res && res.launched) {
        lastAutoLaunchAt = Date.now();
        for (const delay of [3000, 7000, 12000]) {
          setTimeout(() => {
            if (bridge.getStatus().state !== 'connected') {
              bridge.reconnect().catch(() => {});
            }
          }, delay);
        }
      }
      return res;
    } catch (err) {
      return { ok: false, launched: false, error: err?.message || 'Failed to launch IDE.' };
    }
  }

  function sendError(res, err, fallbackMsg) {
    const msg = err?.message || fallbackMsg;
    const code = msg.includes('not connected') ? 503 : 400;
    res.status(code).json({ error: msg });
  }

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/auth/status', (req, res) => {
    res.json({ authenticated: auth.authenticateRequest(req) });
  });

  app.post('/api/auth/login', async (req, res) => {
    const password = req.body?.password;
    if (typeof password !== 'string' || password.length === 0) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const result = auth.attemptLogin(auth.getClientKey(req), password);
    if (!result.ok) {
      if (result.locked) {
        res.status(429).json({
          error: `Too many failed attempts. Retry after ${result.retryAfterSec} seconds.`,
          retryAfterSec: result.retryAfterSec,
        });
        return;
      }
      res.status(401).json({
        error: 'Invalid password.',
        remainingAttempts: result.remainingAttempts,
      });
      return;
    }

    res.setHeader('Set-Cookie', auth.formatSessionCookie(result.token));
    const ideAutoLaunch = await maybeAutoLaunchIde();
    res.json({ ok: true, ideAutoLaunch });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = auth.extractTokenFromRequest(req);
    auth.revokeSession(token);
    res.setHeader('Set-Cookie', auth.formatClearCookie());
    res.json({ ok: true });
  });

  app.get('/api/status', auth.requireAuth, (req, res) => {
    res.json(bridge.getStatus());
  });

  app.get('/api/state', auth.requireAuth, (req, res) => {
    res.json({
      status: bridge.getStatus(),
      state: bridge.getState(),
      bridgeRoot: BRIDGE_ROOT_DIR,
    });
  });

  app.post('/api/message', auth.requireAuth, async (req, res) => {
    try {
      const text = req.body?.text;
      const result = await bridge.sendMessage(text);
      res.json(result);
    } catch (err) {
      const msg = err?.message || 'Failed to send message.';
      const code = msg.includes('not connected') ? 503 : 400;
      res.status(code).json({ error: msg });
    }
  });

  app.get('/api/queue', auth.requireAuth, (req, res) => {
    res.json({ queue: bridge.getState().promptQueue || [] });
  });

  app.delete('/api/queue/:id', auth.requireAuth, (req, res) => {
    try {
      const result = bridge.deleteQueuedPrompt(req.params.id);
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Failed to delete queued prompt.');
    }
  });

  app.post('/api/queue/:id/force', auth.requireAuth, async (req, res) => {
    try {
      const result = await bridge.forceRunQueuedPrompt(req.params.id);
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Failed to force-run queued prompt.');
    }
  });

  app.post('/api/action', auth.requireAuth, async (req, res) => {
    try {
      const { actionId, label } = req.body || {};
      const result = await bridge.clickAction(actionId, label);
      res.json(result);
    } catch (err) {
      const msg = err?.message || 'Failed to execute action.';
      const code = msg.includes('not connected') ? 503 : 400;
      res.status(code).json({ error: msg });
    }
  });

  app.post('/api/ide/launch', auth.requireAuth, async (req, res) => {
    const result = await maybeAutoLaunchIde();
    res.status(result?.ok === false ? 500 : 200).json(result);
  });

  app.post('/api/reconnect', auth.requireAuth, async (req, res) => {
    try {
      const status = await bridge.reconnect();
      res.json({ ok: true, status });
    } catch (err) {
      res.status(503).json({
        ok: false,
        error: err?.message || 'Reconnect failed.',
        status: bridge.getStatus(),
      });
    }
  });

  app.post('/api/refresh', auth.requireAuth, async (req, res) => {
    try {
      const state = await bridge.refresh();
      res.json({ ok: true, state });
    } catch (err) {
      res.status(503).json({ error: err?.message || 'Refresh failed.' });
    }
  });

  app.get('/api/models', auth.requireAuth, async (req, res) => {
    try {
      const result = await bridge.listModels();
      res.json(result);
    } catch (err) {
      const msg = err?.message || 'Failed to list models.';
      const code = msg.includes('not connected') ? 503 : 400;
      res.status(code).json({ error: msg });
    }
  });

  app.get('/api/models/submenu', auth.requireAuth, async (req, res) => {
    try {
      const rawPath = req.query?.path;
      const pathArr = Array.isArray(rawPath)
        ? rawPath.map(String)
        : typeof rawPath === 'string'
          ? rawPath.split(',').map((s) => s.trim()).filter(Boolean)
          : [];
      const result = await bridge.listSubmenu(pathArr);
      res.json(result);
    } catch (err) {
      const msg = err?.message || 'Failed to list submenu options.';
      const code = msg.includes('not connected') ? 503 : 400;
      res.status(code).json({ error: msg });
    }
  });

  app.get('/api/models/efforts', auth.requireAuth, async (req, res) => {
    try {
      const index = req.query?.index ? Number(req.query.index) : undefined;
      const label = req.query?.label ? String(req.query.label) : '';
      const result = await bridge.listModelEfforts({ index, label });
      res.json(result);
    } catch (err) {
      const msg = err?.message || 'Failed to list effort options.';
      const code = msg.includes('not connected') ? 503 : 400;
      res.status(code).json({ error: msg });
    }
  });

  app.post('/api/model', auth.requireAuth, async (req, res) => {
    try {
      const { index, label, effort, path } = req.body || {};
      const result = await bridge.selectModel({ index, label, effort, path });
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Failed to select model.');
    }
  });

  app.get('/api/usage', auth.requireAuth, async (req, res) => {
    try {
      const force = req.query?.refresh === '1' || req.query?.refresh === 'true';
      const usage = await bridge.getUsage({ force });
      res.json(usage);
    } catch (err) {
      sendError(res, err, 'Failed to read Gemini usage limits.');
    }
  });

  app.post('/api/usage/refresh', auth.requireAuth, async (req, res) => {
    try {
      const usage = await bridge.getUsage({ force: true });
      res.json(usage);
    } catch (err) {
      sendError(res, err, 'Failed to refresh Gemini usage limits.');
    }
  });

  async function checkOrResolveUnsavedBeforeSwitch(targetName, unsavedAction) {
    if (unsavedAction === 'cancel') {
      if (typeof bridge.resolveWorkbenchUnsavedState === 'function' && bridge.getStatus().state === 'connected') {
        await bridge.resolveWorkbenchUnsavedState('cancel').catch(() => {});
      }
      return { blocked: true, payload: { ok: true, cancelled: true } };
    }

    if (unsavedAction === 'force') {
      return { blocked: false };
    }

    if (bridge.getStatus().state !== 'connected') {
      return { blocked: false };
    }

    if (!unsavedAction && typeof bridge.checkWorkbenchUnsavedState === 'function') {
      const unsaved = await bridge.checkWorkbenchUnsavedState().catch(() => null);
      if (unsaved && (unsaved.hasDialog || (Array.isArray(unsaved.dirtyFiles) && unsaved.dirtyFiles.length > 0))) {
        return {
          blocked: true,
          payload: {
            ok: false,
            needsSaveConfirmation: true,
            targetName,
            dirtyFiles: unsaved.dirtyFiles || [],
            dialog: unsaved.dialog || null,
            message:
              unsaved.dialog?.message ||
              'IDE に未保存の変更があります。フォルダを切り替える前に保存しますか？',
            detail:
              unsaved.dialog?.detail ||
              '保存しない場合、未保存の変更内容は失われます。',
          },
        };
      }
      return { blocked: false };
    }

    if (
      (unsavedAction === 'save' || unsavedAction === 'discard') &&
      typeof bridge.resolveWorkbenchUnsavedState === 'function'
    ) {
      const resolved = await bridge.resolveWorkbenchUnsavedState(unsavedAction).catch(() => null);
      if (resolved && resolved.hasDialog) {
        return {
          blocked: true,
          payload: {
            ok: false,
            needsSaveConfirmation: true,
            targetName,
            dirtyFiles: resolved.remainingDirtyFiles || [],
            dialog: resolved.dialog,
            message: resolved.dialog?.message || 'IDE 側で保存確認ダイアログが表示されています。',
            detail: resolved.dialog?.detail || '',
          },
        };
      }
      if (
        unsavedAction === 'save' &&
        resolved &&
        Array.isArray(resolved.remainingDirtyFiles) &&
        resolved.remainingDirtyFiles.length > 0
      ) {
        return {
          blocked: true,
          payload: {
            ok: false,
            needsSaveConfirmation: true,
            saveIncomplete: true,
            targetName,
            dirtyFiles: resolved.remainingDirtyFiles,
            dialog: null,
            message: '一部の未保存ファイルを自動保存できませんでした（新規無題ファイルなど）。',
            detail: 'IDE で保存先を指定するか、「保存せずに切替」または「キャンセル」を選択してください。',
          },
        };
      }
    }

    return { blocked: false };
  }

  app.get('/api/workspaces', auth.requireAuth, (req, res) => {
    try {
      const folders = wsMgr.listWorkspaces(workspaceRoot);
      res.json({
        root: workspaceRoot,
        defaultRoot: DEFAULT_WORKSPACE_ROOT,
        currentWorkspace: bridge.getState().currentWorkspace || null,
        folders,
      });
    } catch (err) {
      res.status(400).json({
        error: err?.message || 'Failed to list workspaces.',
        root: workspaceRoot,
        defaultRoot: DEFAULT_WORKSPACE_ROOT,
      });
    }
  });

  app.put('/api/workspaces/root', auth.requireAuth, (req, res) => {
    try {
      const nextRoot = wsMgr.normalizeWorkspaceRoot(req.body?.root);
      workspaceRoot = nextRoot;
      let persisted = false;
      try {
        persisted = persistWorkspaceRoot(config.configPath, workspaceRoot);
      } catch {
        persisted = false;
      }
      const folders = wsMgr.listWorkspaces(workspaceRoot);
      res.json({
        ok: true,
        root: workspaceRoot,
        defaultRoot: DEFAULT_WORKSPACE_ROOT,
        persisted,
        currentWorkspace: bridge.getState().currentWorkspace || null,
        folders,
      });
    } catch (err) {
      sendError(res, err, 'ルートフォルダの変更に失敗しました。');
    }
  });

  app.post('/api/workspaces/open', auth.requireAuth, async (req, res) => {
    try {
      const name = req.body?.name;
      const unsavedAction = typeof req.body?.unsavedAction === 'string' ? req.body.unsavedAction.trim() : '';

      const check = await checkOrResolveUnsavedBeforeSwitch(name, unsavedAction);
      if (check.blocked) {
        res.json(check.payload);
        return;
      }

      const result = wsMgr.openWorkspaceInIde(workspaceRoot, name);
      bridge.scheduleTargetRescan(result?.path || null);
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Failed to open workspace.');
    }
  });

  app.post('/api/workspaces/create', auth.requireAuth, async (req, res) => {
    try {
      const name = req.body?.name;
      const openAfterCreate = req.body?.openAfterCreate !== false;
      const unsavedAction = typeof req.body?.unsavedAction === 'string' ? req.body.unsavedAction.trim() : '';

      if (openAfterCreate) {
        const check = await checkOrResolveUnsavedBeforeSwitch(name, unsavedAction);
        if (check.blocked) {
          res.json(check.payload);
          return;
        }
      }

      const created = wsMgr.createWorkspace(workspaceRoot, name);
      if (openAfterCreate) {
        wsMgr.openWorkspaceInIde(workspaceRoot, created.name);
        bridge.scheduleTargetRescan(created?.path || null);
      }
      res.json({ ok: true, ...created, opened: openAfterCreate });
    } catch (err) {
      sendError(res, err, 'Failed to create workspace.');
    }
  });

  app.get('/api/workspaces/files', auth.requireAuth, (req, res) => {
    try {
      const currentWorkspace = bridge.getState().currentWorkspace;
      if (!currentWorkspace) {
        res.status(400).json({ error: 'IDE で開いている開発フォルダが取得できていません。' });
        return;
      }
      const relPath = typeof req.query?.path === 'string' ? req.query.path : '';
      const result = wsMgr.listWorkspaceFiles(currentWorkspace, relPath);
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Failed to list workspace files.');
    }
  });

  app.get('/api/workspaces/file', auth.requireAuth, (req, res) => {
    try {
      const currentWorkspace = bridge.getState().currentWorkspace;
      if (!currentWorkspace) {
        res.status(400).json({ error: 'IDE で開いている開発フォルダが取得できていません。' });
        return;
      }
      const relPath = typeof req.query?.path === 'string' ? req.query.path : '';
      const result = wsMgr.readWorkspaceFile(currentWorkspace, relPath);
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Failed to read workspace file.');
    }
  });

  app.post('/api/workspaces/file', auth.requireAuth, (req, res) => {
    try {
      const currentWorkspace = bridge.getState().currentWorkspace;
      if (!currentWorkspace) {
        res.status(400).json({ error: 'IDE で開いている開発フォルダが取得できていません。' });
        return;
      }
      const relPath = typeof req.body?.path === 'string' ? req.body.path : '';
      const content = typeof req.body?.content === 'string' ? req.body.content : '';
      const result = wsMgr.createWorkspaceFile(currentWorkspace, relPath, content);
      res.status(201).json(result);
    } catch (err) {
      sendError(res, err, 'Failed to create workspace file.');
    }
  });

  app.put('/api/workspaces/file', auth.requireAuth, (req, res) => {
    try {
      const currentWorkspace = bridge.getState().currentWorkspace;
      if (!currentWorkspace) {
        res.status(400).json({ error: 'IDE で開いている開発フォルダが取得できていません。' });
        return;
      }
      const relPath = typeof req.body?.path === 'string' ? req.body.path : '';
      const content = req.body?.content;
      const result = wsMgr.writeWorkspaceFile(currentWorkspace, relPath, content);
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Failed to save workspace file.');
    }
  });

  app.post('/api/workspaces/git-pull', auth.requireAuth, async (req, res) => {
    try {
      const currentWorkspace = bridge.getState().currentWorkspace;
      if (!currentWorkspace) {
        res.status(400).json({ error: 'IDE で開いている開発フォルダが取得できていません。' });
        return;
      }
      const result = await wsMgr.gitPullWorkspace(currentWorkspace);
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      sendError(res, err, 'Failed to run git pull origin main.');
    }
  });

  app.post('/api/workspaces/powershell', auth.requireAuth, async (req, res) => {
    try {
      const command = req.body?.command;
      const target = req.body?.target === 'bridge' ? 'bridge' : 'workspace';
      const isSelfRestartCmd = typeof command === 'string' && /restart-server\.ps1|stop-server\.ps1/i.test(command);
      const detached = Boolean(req.body?.detached) || isSelfRestartCmd;
      const runId = typeof req.body?.runId === 'string' && req.body.runId.trim() ? req.body.runId.trim() : null;
      const targetDir = target === 'bridge' ? BRIDGE_ROOT_DIR : bridge.getState().currentWorkspace;
      if (!targetDir) {
        res.status(400).json({ error: 'IDE で開いている開発フォルダが取得できていません。' });
        return;
      }
      const result = await wsMgr.runPowerShellCommand(targetDir, command, {
        detached,
        onEvent: (ev) => {
          broadcast({
            type: 'ps_progress',
            data: { runId, path: targetDir, ...ev },
          });
        },
      });
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      sendError(res, err, 'Failed to run PowerShell command.');
    }
  });

  app.get('/api/conversations', auth.requireAuth, async (req, res) => {
    try {
      const result = await bridge.listConversations();
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Failed to list conversations.');
    }
  });

  app.post('/api/conversations/select', auth.requireAuth, async (req, res) => {
    try {
      const { id, href } = req.body || {};
      const result = await bridge.selectConversation({ id, href });
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Failed to select conversation.');
    }
  });

  app.post('/api/conversations/new', auth.requireAuth, async (req, res) => {
    try {
      const result = await bridge.newConversation();
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Failed to start new conversation.');
    }
  });

  app.use(
    express.static(PUBLIC_DIR, {
      index: 'index.html',
      etag: true,
      setHeaders: (res) => {
        res.setHeader('Cache-Control', 'no-cache');
      },
    })
  );

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  function broadcast(payload) {
    const serialized = JSON.stringify(payload);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    }
  }

  const onStatus = (status) => broadcast({ type: 'status', data: status });
  const onState = (state) => broadcast({ type: 'state', data: state });
  bridge.on('status', onStatus);
  bridge.on('state', onState);

  const heartbeatInterval = setInterval(() => {
    for (const client of wss.clients) {
      if (client.isAlive === false) {
        client.terminate();
        continue;
      }
      client.isAlive = false;
      client.ping();
    }
  }, 30000);

  server.on('upgrade', (req, socket, head) => {
    let pathname = '/';
    try {
      pathname = new URL(req.url || '/', 'http://localhost').pathname;
    } catch {
      socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
      socket.destroy();
      return;
    }

    if (pathname !== '/ws') {
      socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
      socket.destroy();
      return;
    }

    if (!auth.authenticateRequest(req)) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  wss.on('connection', (ws) => {
    ws.isAlive = true;
    ws.on('pong', () => {
      ws.isAlive = true;
    });
    ws.send(JSON.stringify({ type: 'status', data: bridge.getStatus() }));
    ws.send(JSON.stringify({ type: 'state', data: bridge.getState() }));
  });

  async function start() {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(config.port, config.host, () => {
        server.removeListener('error', reject);
        resolve();
      });
    });
    await bridge.start();
    return server.address();
  }

  async function stop() {
    clearInterval(heartbeatInterval);
    bridge.off('status', onStatus);
    bridge.off('state', onState);
    bridge.stop();
    for (const client of wss.clients) {
      try {
        client.terminate();
      } catch {}
    }
    await new Promise((resolve) => wss.close(resolve));
    if (server.listening) {
      await new Promise((resolve) => server.close(resolve));
    }
  }

  return { app, server, wss, bridge, auth, start, stop };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isMain) {
  let appServer;
  try {
    const config = loadConfig();
    appServer = createAppServer(config);
    const addr = await appServer.start();
    const listenPort = typeof addr === 'object' && addr ? addr.port : config.port;
    console.log(`[Bridge] Listening on http://${config.host}:${listenPort}`);
    console.log(`[Bridge] Watching Antigravity CDP at http://${config.cdpHost}:${config.cdpPort}`);
  } catch (err) {
    console.error(`[Bridge] Startup error: ${err.message}`);
    process.exit(1);
  }

  const shutdown = async () => {
    console.log('\n[Bridge] Shutting down...');
    if (appServer) {
      await appServer.stop();
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
