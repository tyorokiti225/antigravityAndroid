import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  createWorkspace,
  createWorkspaceFile,
  gitPullWorkspace,
  launchIdeWithCdp,
  listWorkspaceFiles,
  listWorkspaces,
  normalizeWorkspaceRoot,
  readWorkspaceFile,
  openWorkspaceInIde,
  resolveSafeChildPath,
  runPowerShellCommand,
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

test('gitPullWorkspace validates target folder and runs powershell git pull origin main on Windows', async () => {
  await assert.rejects(() => gitPullWorkspace(''), /開発フォルダ/);

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-gitpull-'));
  try {
    await assert.rejects(() => gitPullWorkspace(tmpRoot), /\.git/);
    fs.mkdirSync(path.join(tmpRoot, '.git'));

    const calls = [];
    const res = await gitPullWorkspace(tmpRoot, {
      platform: 'win32',
      execRunner: async (cmd, args, opts) => {
        calls.push({ cmd, args, opts });
        return { exitCode: 0, stdout: 'Already up to date.', stderr: '' };
      },
    });
    assert.equal(res.ok, true);
    assert.equal(res.shell, 'powershell');
    assert.equal(res.stdout, 'Already up to date.');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].cmd, 'powershell.exe');
    assert.deepEqual(calls[0].args, ['-NoProfile', '-NonInteractive', '-Command', 'git pull origin main']);
    assert.equal(calls[0].opts.cwd, tmpRoot);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('runPowerShellCommand streams progress events and supports detached restart commands on Windows', async () => {
  await assert.rejects(() => runPowerShellCommand('', 'git status'), /フォルダ/);
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-ps-'));
  try {
    await assert.rejects(() => runPowerShellCommand(tmpRoot, '   '), /コマンド/);

    const events = [];
    const res = await runPowerShellCommand(tmpRoot, 'git status', {
      platform: 'win32',
      onEvent: (ev) => events.push(ev),
      execRunner: async (cmd, args, opts) => {
        assert.equal(cmd, 'powershell.exe');
        assert.deepEqual(args, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', 'git status']);
        assert.equal(opts.cwd, tmpRoot);
        return { exitCode: 0, stdout: 'On branch main', stderr: '' };
      },
    });
    assert.equal(res.ok, true);
    assert.equal(res.detached, false);
    assert.equal(res.stdout, 'On branch main');
    assert.ok(events.some((e) => e.phase === 'start'));
    assert.ok(events.some((e) => e.phase === 'stdout' && e.chunk.includes('On branch main')));
    assert.ok(events.some((e) => e.phase === 'done' && e.exitCode === 0));

    const detachedCalls = [];
    const detRes = await runPowerShellCommand(tmpRoot, '.\\stop-server.ps1\n.\\start-server.ps1', {
      platform: 'win32',
      detached: true,
      execDetached: (cmd, args, opts) => detachedCalls.push({ cmd, args, opts }),
    });
    assert.equal(detRes.ok, true);
    assert.equal(detRes.detached, true);
    assert.equal(detachedCalls.length, 1);
    assert.equal(detachedCalls[0].cmd, 'powershell.exe');
    assert.ok(detachedCalls[0].args[4].includes('Start-Sleep -Milliseconds 500;'));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('listWorkspaceFiles and readWorkspaceFile browse safely, reject traversal, and detect binary files', () => {
  const tmpWs = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-files-'));
  try {
    fs.mkdirSync(path.join(tmpWs, 'src'));
    fs.writeFileSync(path.join(tmpWs, 'README.md'), 'line1\nline2', 'utf8');
    fs.writeFileSync(path.join(tmpWs, 'src', 'index.js'), 'console.log("ok");', 'utf8');
    fs.writeFileSync(path.join(tmpWs, 'bin.dat'), Buffer.from([0x89, 0x50, 0x00, 0x47]));

    const rootList = listWorkspaceFiles(tmpWs, '');
    assert.equal(rootList.currentPath, '');
    assert.equal(rootList.parentPath, null);
    assert.equal(rootList.entries[0].type, 'dir');
    assert.equal(rootList.entries[0].name, 'src');
    assert.ok(rootList.entries.some((e) => e.name === 'README.md' && e.type === 'file'));

    const subList = listWorkspaceFiles(tmpWs, 'src');
    assert.equal(subList.currentPath, 'src');
    assert.equal(subList.parentPath, '');
    assert.equal(subList.entries[0].path, 'src/index.js');

    const textFile = readWorkspaceFile(tmpWs, 'README.md');
    assert.equal(textFile.isBinary, false);
    assert.equal(textFile.truncated, false);
    assert.equal(textFile.lineCount, 2);
    assert.equal(textFile.content, 'line1\nline2');

    const binFile = readWorkspaceFile(tmpWs, 'bin.dat');
    assert.equal(binFile.isBinary, true);
    assert.equal(binFile.content, '');

    assert.throws(() => listWorkspaceFiles(tmpWs, '../outside'), /許可されていません/);
    assert.throws(() => readWorkspaceFile(tmpWs, '../../etc/passwd'), /許可されていません/);
  } finally {
    fs.rmSync(tmpWs, { recursive: true, force: true });
  }
});

test('createWorkspaceFile creates a new file safely and rejects duplicates or traversal', () => {
  const tmpWs = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-newfile-'));
  try {
    const created = createWorkspaceFile(tmpWs, 'notes.txt', 'hello');
    assert.equal(created.ok, true);
    assert.equal(created.name, 'notes.txt');
    assert.equal(readWorkspaceFile(tmpWs, 'notes.txt').content, 'hello');

    assert.throws(() => createWorkspaceFile(tmpWs, 'notes.txt', ''), /既に存在/);
    assert.throws(() => createWorkspaceFile(tmpWs, '../evil.txt', ''), /許可されていません/);
  } finally {
    fs.rmSync(tmpWs, { recursive: true, force: true });
  }
});

test('launchIdeWithCdp skips launch when CDP is active and spawns IDE with CDP port when stopped', async () => {
  const already = await launchIdeWithCdp({
    cdpPort: 9000,
    checkCdp: async () => true,
    execLauncher: () => {
      throw new Error('Should not launch when already running');
    },
  });
  assert.equal(already.ok, true);
  assert.equal(already.launched, false);
  assert.equal(already.alreadyRunning, true);

  const calls = [];
  const launched = await launchIdeWithCdp({
    cdpPort: 9000,
    ideExecutable: 'C:\\Mock\\Antigravity IDE.exe',
    checkCdp: async () => false,
    execLauncher: (exe, args) => calls.push({ exe, args }),
  });
  assert.equal(launched.ok, true);
  assert.equal(launched.launched, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].exe, 'C:\\Mock\\Antigravity IDE.exe');
  assert.deepEqual(calls[0].args, ['--remote-debugging-port=9000']);
});

test('normalizeWorkspaceRoot validates directories, trims quotes, and rejects invalid paths', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-root-'));
  const filePath = path.join(tmpRoot, 'sample.txt');
  fs.writeFileSync(filePath, 'ok', 'utf8');
  try {
    assert.equal(normalizeWorkspaceRoot(tmpRoot), path.resolve(tmpRoot));
    assert.equal(normalizeWorkspaceRoot(` "${tmpRoot}" `), path.resolve(tmpRoot));
    assert.throws(() => normalizeWorkspaceRoot(''), /入力してください/);
    assert.throws(() => normalizeWorkspaceRoot(path.join(tmpRoot, 'does-not-exist')), /見つかりません/);
    assert.throws(() => normalizeWorkspaceRoot(filePath), /フォルダではありません/);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
