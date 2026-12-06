import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  createWorkspace,
  listWorkspaces,
  openWorkspaceInIde,
  resolveSafeChildPath,
  validateFolderName,
} from '../src/workspace-manager.js';

test('validateFolderName and resolveSafeChildPath reject traversal and invalid Windows names', () => {
  for (const bad of ['', '   ', '.', '..', '../secret', 'a/b', 'a\\b', 'bad:name', 'bad*name', 'con', 'NUL.txt', 'dot.']) {
    assert.throws(() => validateFolderName(bad), /./, `Expected rejection for "${bad}"`);
    assert.throws(() => resolveSafeChildPath('C:\\xampp\\htdocs', bad), /./);
  }

  const ok = resolveSafeChildPath('C:\\xampp\\htdocs', 'my-new-app_01');
  assert.equal(ok.name, 'my-new-app_01');
  assert.equal(ok.targetPath.toLowerCase(), path.resolve('C:\\xampp\\htdocs', 'my-new-app_01').toLowerCase());
});

test('listWorkspaces, createWorkspace, and openWorkspaceInIde manage folders safely', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-ws-'));
  try {
    fs.mkdirSync(path.join(tmpRoot, 'alpha'));
    fs.writeFileSync(path.join(tmpRoot, 'not-a-dir.txt'), 'hello');

    const created = createWorkspace(tmpRoot, 'beta_project');
    assert.equal(created.name, 'beta_project');
    assert.equal(fs.existsSync(created.path), true);

    assert.throws(() => createWorkspace(tmpRoot, 'beta_project'), /already exists/i);

    const list = listWorkspaces(tmpRoot);
    assert.equal(list.length, 2);
    assert.ok(list.some((f) => f.name === 'alpha'));
    assert.ok(list.some((f) => f.name === 'beta_project'));

    const launched = [];
    const res = openWorkspaceInIde(tmpRoot, 'beta_project', {
      ideExecutable: 'C:\\Mock\\Antigravity IDE.exe',
      execLauncher: (exe, args) => launched.push({ exe, args }),
    });
    assert.equal(res.ok, true);
    assert.equal(launched.length, 1);
    assert.deepEqual(launched[0].args, ['--reuse-window', created.path]);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
