import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createAuthManager, parseCookies } from '../src/auth.js';
import { DEFAULT_WORKSPACE_ROOT, loadConfig, persistWorkspaceRoot } from '../src/config.js';

test('parseCookies decodes multiple cookies safely', () => {
  const cookies = parseCookies('foo=bar; ag_bridge_session=abc%20123; empty=');
  assert.equal(cookies.foo, 'bar');
  assert.equal(cookies.ag_bridge_session, 'abc 123');
  assert.equal(cookies.empty, '');
});

test('authManager verifies passwords, creates sessions, and enforces rate limit', () => {
  const auth = createAuthManager({
    password: 'StrongPassword!99',
    sessionTtlMs: 60000,
    maxAttempts: 3,
    lockDurationMs: 5000,
  });

  const fail1 = auth.attemptLogin('10.0.0.1', 'wrong1');
  assert.equal(fail1.ok, false);
  assert.equal(fail1.locked, false);
  assert.equal(fail1.remainingAttempts, 2);

  const fail2 = auth.attemptLogin('10.0.0.1', 'wrong2');
  assert.equal(fail2.ok, false);
  assert.equal(fail2.remainingAttempts, 1);

  const fail3 = auth.attemptLogin('10.0.0.1', 'wrong3');
  assert.equal(fail3.ok, false);
  assert.equal(fail3.locked, true);
  assert.ok(fail3.retryAfterSec >= 1);

  // Even the right password is blocked while IP is locked
  const duringLock = auth.attemptLogin('10.0.0.1', 'StrongPassword!99');
  assert.equal(duringLock.ok, false);
  assert.equal(duringLock.locked, true);

  // Another client IP can still log in
  const success = auth.attemptLogin('10.0.0.2', 'StrongPassword!99');
  assert.equal(success.ok, true);
  assert.ok(success.token);
  assert.equal(auth.verifySession(success.token), true);

  auth.revokeSession(success.token);
  assert.equal(auth.verifySession(success.token), false);
});

test('loadConfig rejects placeholder password and applies env overrides', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-cfg-'));
  const cfgPath = path.join(tmpDir, 'config.json');
  fs.writeFileSync(
    cfgPath,
    JSON.stringify({
      host: '127.0.0.1',
      port: 3563,
      cdpHost: '127.0.0.1',
      cdpPort: 9000,
      password: 'CHANGE_ME_STRONG_PASSWORD',
    })
  );

  assert.throws(() => loadConfig({ cwd: tmpDir, env: {} }), /password/i);

  const loaded = loadConfig({
    cwd: tmpDir,
    env: {
      BRIDGE_PASSWORD: 'MyOverridePassword123',
      BRIDGE_PORT: '4000',
      CDP_PORT: '9222',
    },
  });
  assert.equal(loaded.port, 4000);
  assert.equal(loaded.cdpPort, 9222);
  assert.equal(loaded.password, 'MyOverridePassword123');
  assert.equal(loaded.workspaceRoot, DEFAULT_WORKSPACE_ROOT);
  assert.equal(loaded.workspaceRoot, 'C:\\');

  const wrote = persistWorkspaceRoot(loaded.configPath, 'D:\\dev');
  assert.equal(wrote, true);
  const reloaded = loadConfig({ cwd: tmpDir, env: { BRIDGE_PASSWORD: 'MyOverridePassword123' } });
  assert.equal(reloaded.workspaceRoot, 'D:\\dev');

  fs.rmSync(tmpDir, { recursive: true, force: true });
});
