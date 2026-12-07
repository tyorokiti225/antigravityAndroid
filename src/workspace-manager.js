import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const INVALID_WIN_CHARS_RE = /[<>:"/\\|?*\u0000-\u001f]/;
const RESERVED_WIN_NAMES_RE = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

/**
 * Validate a single child folder name under workspaceRoot.
 * @param {unknown} rawName
 * @returns {string}
 */
export function validateFolderName(rawName) {
  if (typeof rawName !== 'string') {
    throw new Error('Folder name must be a string.');
  }
  const name = rawName.trim();
  if (!name) {
    throw new Error('Folder name cannot be empty.');
  }
  if (name.length > 120) {
    throw new Error('Folder name must be 120 characters or fewer.');
  }
  if (name === '.' || name === '..' || name.includes('..')) {
    throw new Error('Invalid folder name.');
  }
  if (INVALID_WIN_CHARS_RE.test(name)) {
    throw new Error('Folder name contains invalid characters (< > : " / \\ | ? *).');
  }
  if (name.endsWith('.') || name.endsWith(' ')) {
    throw new Error('Folder name cannot end with a dot or space.');
  }
  if (RESERVED_WIN_NAMES_RE.test(name)) {
    throw new Error('Folder name is a reserved Windows device name.');
  }
  return name;
}

/**
 * Resolve a child folder path safely, guaranteeing it stays directly inside rootDir.
 * @param {string} rootDir
 * @param {string} rawName
 * @returns {{ name: string, targetPath: string }}
 */
export function resolveSafeChildPath(rootDir, rawName) {
  const resolvedRoot = path.resolve(rootDir);
  const name = validateFolderName(rawName);
  const targetPath = path.resolve(resolvedRoot, name);

  if (path.dirname(targetPath).toLowerCase() !== resolvedRoot.toLowerCase()) {
    throw new Error('Path traversal is not allowed.');
  }
  return { name, targetPath };
}

/**
 * Validate and normalize a user-specified workspace root directory path.
 * @param {unknown} rawRoot
 * @returns {string}
 */
export function normalizeWorkspaceRoot(rawRoot) {
  if (typeof rawRoot !== 'string') {
    throw new Error('ルートフォルダのパスを入力してください。');
  }
  let cleaned = rawRoot.trim();
  if ((cleaned.startsWith('"') && cleaned.endsWith('"')) || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  if (!cleaned) {
    throw new Error('ルートフォルダのパスを入力してください。');
  }
  // Handle Windows drive letter without trailing slash (e.g. "C:" -> "C:\")
  if (/^[a-zA-Z]:$/.test(cleaned)) {
    cleaned += '\\';
  }
  const resolved = path.resolve(cleaned);
  if (!fs.existsSync(resolved)) {
    throw new Error(`指定されたルートフォルダが見つかりません: ${resolved}`);
  }
  if (!fs.statSync(resolved).isDirectory()) {
    throw new Error(`指定されたパスはフォルダではありません: ${resolved}`);
  }
  return resolved;
}

/**
 * List subdirectories inside workspaceRoot sorted by most recently modified first.
 * @param {string} rootDir
 */
export function listWorkspaces(rootDir) {
  const resolvedRoot = path.resolve(rootDir);
  if (!fs.existsSync(resolvedRoot)) {
    throw new Error(`Workspace root not found: ${resolvedRoot}`);
  }

  const entries = fs.readdirSync(resolvedRoot, { withFileTypes: true });
  const folders = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const fullPath = path.join(resolvedRoot, entry.name);
    let updatedAt = null;
    let mtimeMs = 0;
    try {
      const st = fs.statSync(fullPath);
      mtimeMs = st.mtimeMs;
      updatedAt = st.mtime.toISOString();
    } catch {}
    folders.push({
      name: entry.name,
      path: fullPath,
      updatedAt,
      _mtimeMs: mtimeMs,
    });
  }

  folders.sort((a, b) => b._mtimeMs - a._mtimeMs || a.name.localeCompare(b.name));
  return folders.map(({ _mtimeMs, ...rest }) => rest);
}

/**
 * Create a new folder directly inside workspaceRoot.
 * @param {string} rootDir
 * @param {string} rawName
 */
export function createWorkspace(rootDir, rawName) {
  const resolvedRoot = path.resolve(rootDir);
  if (!fs.existsSync(resolvedRoot)) {
    throw new Error(`Workspace root not found: ${resolvedRoot}`);
  }
  const { name, targetPath } = resolveSafeChildPath(resolvedRoot, rawName);
  if (fs.existsSync(targetPath)) {
    throw new Error(`Folder "${name}" already exists.`);
  }
  fs.mkdirSync(targetPath, { recursive: false });
  return { name, path: targetPath };
}

/**
 * Locate the installed Antigravity IDE executable on Windows.
 * @returns {string | null}
 */
export function findIdeExecutable() {
  const localAppData = process.env.LOCALAPPDATA || '';
  const candidates = [
    path.join(localAppData, 'Programs', 'Antigravity IDE', 'Antigravity IDE.exe'),
    path.join(localAppData, 'Programs', 'Antigravity', 'Antigravity.exe'),
  ];
  for (const p of candidates) {
    if (p && fs.existsSync(p)) {
      return p;
    }
  }
  return null;
}

/**
 * Open a folder inside the running Antigravity IDE window.
 * @param {string} rootDir
 * @param {string} rawName
 * @param {{ execLauncher?: (exePath: string, args: string[]) => void, ideExecutable?: string }} [options]
 */
export function openWorkspaceInIde(rootDir, rawName, options = {}) {
  const { name, targetPath } = resolveSafeChildPath(rootDir, rawName);
  if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isDirectory()) {
    throw new Error(`Folder "${name}" does not exist.`);
  }

  const exePath = options.ideExecutable || findIdeExecutable();
  if (!exePath) {
    throw new Error('Antigravity IDE executable not found.');
  }

  const args = ['--reuse-window', targetPath];

  if (typeof options.execLauncher === 'function') {
    options.execLauncher(exePath, args);
  } else {
    const child = spawn(exePath, args, {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    });
    child.unref();
  }

  return { ok: true, name, path: targetPath };
}

/**
 * Execute `git pull origin main` via PowerShell inside the currently open IDE workspace directory.
 * @param {string} workspacePath
 * @param {{ execRunner?: (cmd: string, args: string[], opts: object) => Promise<{ exitCode: number, stdout: string, stderr: string }>, platform?: string, skipFsCheck?: boolean }} [options]
 */
export async function gitPullWorkspace(workspacePath, options = {}) {
  if (typeof workspacePath !== 'string' || !workspacePath.trim()) {
    throw new Error('IDE で開いている開発フォルダが取得できません。');
  }
  const targetPath = workspacePath.trim();

  if (!options.skipFsCheck) {
    if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isDirectory()) {
      throw new Error(`対象フォルダが見つかりません: ${targetPath}`);
    }
    if (!fs.existsSync(path.join(targetPath, '.git'))) {
      throw new Error(`Git リポジトリではありません (.git が見つかりません): ${targetPath}`);
    }
  }

  const platform = options.platform || process.platform;
  const isWin = platform === 'win32';
  const cmd = isWin ? 'powershell.exe' : 'git';
  const args = isWin
    ? ['-NoProfile', '-NonInteractive', '-Command', 'git pull origin main']
    : ['pull', 'origin', 'main'];

  const run =
    typeof options.execRunner === 'function'
      ? options.execRunner
      : (command, commandArgs, spawnOpts) =>
          new Promise((resolve, reject) => {
            const child = spawn(command, commandArgs, {
              ...spawnOpts,
              stdio: ['ignore', 'pipe', 'pipe'],
              windowsHide: true,
            });
            let stdout = '';
            let stderr = '';
            let settled = false;
            const timer = setTimeout(() => {
              if (settled) return;
              settled = true;
              try {
                child.kill();
              } catch {}
              reject(new Error('git pull origin main がタイムアウトしました (60秒)。'));
            }, 60_000);

            child.stdout.on('data', (chunk) => {
              stdout += String(chunk);
            });
            child.stderr.on('data', (chunk) => {
              stderr += String(chunk);
            });
            child.on('error', (err) => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              reject(err);
            });
            child.on('close', (code) => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              resolve({
                exitCode: typeof code === 'number' ? code : 1,
                stdout: stdout.trim(),
                stderr: stderr.trim(),
              });
            });
          });

  const result = await run(cmd, args, { cwd: targetPath });
  return {
    ok: result.exitCode === 0,
    path: targetPath,
    command: 'git pull origin main',
    shell: isWin ? 'powershell' : 'git',
    exitCode: result.exitCode,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
  };
}

const MAX_PS_COMMAND_LENGTH = 4000;
const MAX_PS_OUTPUT_LENGTH = 65536;

/**
 * Execute an arbitrary PowerShell command inside a target directory with live progress callbacks.
 * Supports synchronous execution (streams stdout/stderr via onEvent) and detached background execution
 * (useful for self-restart commands like `.\stop-server.ps1; .\start-server.ps1`).
 * @param {string} targetDir
 * @param {string} rawCommand
 * @param {{
 *   detached?: boolean,
 *   timeoutMs?: number,
 *   platform?: string,
 *   skipFsCheck?: boolean,
 *   onEvent?: (ev: { phase: string, chunk?: string, exitCode?: number, elapsedMs: number, message?: string }) => void,
 *   execRunner?: (cmd: string, args: string[], opts: object) => Promise<{ exitCode: number, stdout: string, stderr: string }>,
 *   execDetached?: (cmd: string, args: string[], opts: object) => void,
 * }} [options]
 */
export async function runPowerShellCommand(targetDir, rawCommand, options = {}) {
  if (typeof targetDir !== 'string' || !targetDir.trim()) {
    throw new Error('実行対象のフォルダが指定されていません。');
  }
  if (typeof rawCommand !== 'string' || !rawCommand.trim()) {
    throw new Error('実行する PowerShell コマンドを入力してください。');
  }
  const command = rawCommand.trim();
  if (command.length > MAX_PS_COMMAND_LENGTH) {
    throw new Error(`コマンドが長すぎます（最大 ${MAX_PS_COMMAND_LENGTH} 文字）。`);
  }

  const targetPath = targetDir.trim();
  if (!options.skipFsCheck) {
    if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isDirectory()) {
      throw new Error(`対象フォルダが見つかりません: ${targetPath}`);
    }
  }

  const startedAt = Date.now();
  const emitEvent = (ev) => {
    if (typeof options.onEvent === 'function') {
      try {
        options.onEvent({ ...ev, elapsedMs: Date.now() - startedAt });
      } catch {}
    }
  };

  const platform = options.platform || process.platform;
  const isWin = platform === 'win32';
  const detached = Boolean(options.detached);
  const timeoutMs = Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : 60_000;

  emitEvent({ phase: 'start', message: command });

  if (detached) {
    const cmd = isWin ? 'powershell.exe' : 'sh';
    const detachedCommand = isWin ? `Start-Sleep -Milliseconds 500; ${command}` : `sleep 0.5; ${command}`;
    const args = isWin
      ? ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', detachedCommand]
      : ['-c', detachedCommand];

    if (typeof options.execDetached === 'function') {
      options.execDetached(cmd, args, { cwd: targetPath });
    } else {
      const child = spawn(cmd, args, {
        cwd: targetPath,
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
      child.unref();
    }

    const msg =
      'バックグラウンドで PowerShell コマンドを開始しました。サーバー再起動の場合は数秒後に自動再接続されます。';
    emitEvent({ phase: 'done', exitCode: 0, message: msg });

    return {
      ok: true,
      detached: true,
      path: targetPath,
      command,
      shell: isWin ? 'powershell' : 'sh',
      exitCode: 0,
      elapsedMs: Date.now() - startedAt,
      stdout: msg,
      stderr: '',
    };
  }

  const cmd = isWin ? 'powershell.exe' : 'sh';
  const args = isWin
    ? ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', command]
    : ['-c', command];

  const run =
    typeof options.execRunner === 'function'
      ? options.execRunner
      : (bin, binArgs, spawnOpts) =>
          new Promise((resolve, reject) => {
            const child = spawn(bin, binArgs, {
              ...spawnOpts,
              stdio: ['ignore', 'pipe', 'pipe'],
              windowsHide: true,
            });
            let stdout = '';
            let stderr = '';
            let settled = false;
            const timer = setTimeout(() => {
              if (settled) return;
              settled = true;
              try {
                child.kill();
              } catch {}
              const errMsg = `コマンドがタイムアウトしました (${Math.round(timeoutMs / 1000)}秒)。常駐・再起動コマンドはバックグラウンド実行を使用してください。`;
              emitEvent({ phase: 'error', message: errMsg });
              reject(new Error(errMsg));
            }, timeoutMs);

            child.stdout.on('data', (chunk) => {
              const text = String(chunk);
              if (stdout.length < MAX_PS_OUTPUT_LENGTH) {
                stdout += text;
              }
              emitEvent({ phase: 'stdout', chunk: text });
            });
            child.stderr.on('data', (chunk) => {
              const text = String(chunk);
              if (stderr.length < MAX_PS_OUTPUT_LENGTH) {
                stderr += text;
              }
              emitEvent({ phase: 'stderr', chunk: text });
            });
            child.on('error', (err) => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              emitEvent({ phase: 'error', message: err?.message || String(err) });
              reject(err);
            });
            child.on('close', (code) => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              const exitCode = typeof code === 'number' ? code : 1;
              emitEvent({ phase: 'done', exitCode });
              resolve({
                exitCode,
                stdout: stdout.slice(0, MAX_PS_OUTPUT_LENGTH).trim(),
                stderr: stderr.slice(0, MAX_PS_OUTPUT_LENGTH).trim(),
              });
            });
          });

  const result = await run(cmd, args, { cwd: targetPath });
  if (typeof options.execRunner === 'function') {
    if (result.stdout) emitEvent({ phase: 'stdout', chunk: result.stdout });
    if (result.stderr) emitEvent({ phase: 'stderr', chunk: result.stderr });
    emitEvent({ phase: 'done', exitCode: result.exitCode });
  }

  return {
    ok: result.exitCode === 0,
    detached: false,
    path: targetPath,
    command,
    shell: isWin ? 'powershell' : 'sh',
    exitCode: result.exitCode,
    elapsedMs: Date.now() - startedAt,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
  };
}

const MAX_READ_FILE_BYTES = 256 * 1024; // 256 KB

/**
 * Safely resolve a relative path inside a workspace directory, preventing path traversal.
 * @param {string} workspaceDir
 * @param {string} [rawRelPath='']
 * @returns {{ rootPath: string, relPath: string, fullPath: string }}
 */
export function resolveSafeWorkspaceEntry(workspaceDir, rawRelPath = '') {
  if (typeof workspaceDir !== 'string' || !workspaceDir.trim()) {
    throw new Error('IDE で開いている開発フォルダが取得できていません。');
  }
  const rootPath = path.resolve(workspaceDir.trim());
  if (!fs.existsSync(rootPath) || !fs.statSync(rootPath).isDirectory()) {
    throw new Error(`開発フォルダが見つかりません: ${rootPath}`);
  }

  const cleaned = String(rawRelPath || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .trim();

  const fullPath = cleaned ? path.resolve(rootPath, cleaned) : rootPath;
  const rel = path.relative(rootPath, fullPath);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error('フォルダ外へのアクセスは許可されていません。');
  }

  return {
    rootPath,
    relPath: rel ? rel.replace(/\\/g, '/') : '',
    fullPath,
  };
}

/**
 * List directories and files inside a workspace subdirectory (folders first, then files).
 * @param {string} workspaceDir
 * @param {string} [rawRelPath='']
 */
export function listWorkspaceFiles(workspaceDir, rawRelPath = '') {
  const { rootPath, relPath, fullPath } = resolveSafeWorkspaceEntry(workspaceDir, rawRelPath);
  if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isDirectory()) {
    throw new Error(`ディレクトリが見つかりません: ${relPath || '/'}`);
  }

  const dirents = fs.readdirSync(fullPath, { withFileTypes: true });
  const entries = [];

  for (const d of dirents) {
    const childRel = relPath ? `${relPath}/${d.name}` : d.name;
    const childFull = path.join(fullPath, d.name);
    let size = 0;
    let updatedAt = null;
    const isDir = d.isDirectory();
    try {
      const st = fs.statSync(childFull);
      size = isDir ? 0 : st.size;
      updatedAt = st.mtime.toISOString();
    } catch {}

    entries.push({
      name: d.name,
      path: childRel,
      type: isDir ? 'dir' : 'file',
      size,
      updatedAt,
    });
  }

  entries.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });

  const parentPath = relPath ? relPath.split('/').slice(0, -1).join('/') : null;

  return {
    root: rootPath,
    currentPath: relPath,
    parentPath,
    entries,
  };
}

/**
 * Read a text file inside the workspace safely (with binary detection and size cap).
 * @param {string} workspaceDir
 * @param {string} rawRelPath
 */
export function readWorkspaceFile(workspaceDir, rawRelPath) {
  const { relPath, fullPath } = resolveSafeWorkspaceEntry(workspaceDir, rawRelPath);
  if (!relPath) {
    throw new Error('ファイルパスを指定してください。');
  }
  if (!fs.existsSync(fullPath)) {
    throw new Error(`ファイルが見つかりません: ${relPath}`);
  }
  const st = fs.statSync(fullPath);
  if (!st.isFile()) {
    throw new Error(`ファイルではありません: ${relPath}`);
  }

  const bytesToRead = Math.min(st.size, MAX_READ_FILE_BYTES);
  const buf = Buffer.alloc(bytesToRead);
  if (bytesToRead > 0) {
    const fd = fs.openSync(fullPath, 'r');
    try {
      fs.readSync(fd, buf, 0, bytesToRead, 0);
    } finally {
      fs.closeSync(fd);
    }
  }

  // Detect binary content by checking for NUL bytes in the first 4KB
  const probeLen = Math.min(buf.length, 4096);
  let isBinary = false;
  for (let i = 0; i < probeLen; i++) {
    if (buf[i] === 0) {
      isBinary = true;
      break;
    }
  }

  const truncated = st.size > MAX_READ_FILE_BYTES;
  const content = isBinary ? '' : buf.toString('utf8');
  const lineCount = isBinary ? 0 : content.length === 0 ? 0 : content.split(/\r?\n/).length;

  return {
    name: path.basename(fullPath),
    path: relPath,
    size: st.size,
    updatedAt: st.mtime.toISOString(),
    isBinary,
    truncated,
    lineCount,
    content,
  };
}

const MAX_WRITE_FILE_BYTES = 1024 * 1024; // 1 MB

/**
 * Safely write UTF-8 text content to an existing text file inside the workspace.
 * @param {string} workspaceDir
 * @param {string} rawRelPath
 * @param {string} content
 */
export function writeWorkspaceFile(workspaceDir, rawRelPath, content) {
  const { relPath, fullPath } = resolveSafeWorkspaceEntry(workspaceDir, rawRelPath);
  if (!relPath) {
    throw new Error('ファイルパスを指定してください。');
  }
  if (typeof content !== 'string') {
    throw new Error('ファイル内容は文字列で指定してください。');
  }
  const byteLen = Buffer.byteLength(content, 'utf8');
  if (byteLen > MAX_WRITE_FILE_BYTES) {
    throw new Error('ファイルサイズが大きすぎます（最大 1 MB）。');
  }
  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
    throw new Error(`フォルダには保存できません: ${relPath}`);
  }

  fs.writeFileSync(fullPath, content, 'utf8');
  const st = fs.statSync(fullPath);
  const lineCount = content.length === 0 ? 0 : content.split(/\r?\n/).length;

  return {
    ok: true,
    name: path.basename(fullPath),
    path: relPath,
    size: st.size,
    updatedAt: st.mtime.toISOString(),
    lineCount,
  };
}

/**
 * Create a new text file inside the workspace (fails if it already exists).
 * @param {string} workspaceDir
 * @param {string} rawRelPath
 * @param {string} [initialContent='']
 */
export function createWorkspaceFile(workspaceDir, rawRelPath, initialContent = '') {
  const { relPath, fullPath } = resolveSafeWorkspaceEntry(workspaceDir, rawRelPath);
  if (!relPath) {
    throw new Error('作成するファイル名を入力してください。');
  }
  const baseName = path.basename(fullPath);
  validateFolderName(baseName);

  if (fs.existsSync(fullPath)) {
    throw new Error(`同名のファイルまたはフォルダが既に存在します: ${relPath}`);
  }
  const parentDir = path.dirname(fullPath);
  if (!fs.existsSync(parentDir) || !fs.statSync(parentDir).isDirectory()) {
    throw new Error('親フォルダが存在しません。');
  }

  const content = typeof initialContent === 'string' ? initialContent : '';
  fs.writeFileSync(fullPath, content, 'utf8');
  const st = fs.statSync(fullPath);
  const lineCount = content.length === 0 ? 0 : content.split(/\r?\n/).length;

  return {
    ok: true,
    name: baseName,
    path: relPath,
    size: st.size,
    updatedAt: st.mtime.toISOString(),
    lineCount,
  };
}

/**
 * Launch Antigravity IDE with CDP enabled if CDP is not already listening.
 * @param {{
 *   cdpHost?: string,
 *   cdpPort?: number,
 *   workspacePath?: string | null,
 *   ideExecutable?: string | null,
 *   checkCdp?: () => Promise<boolean>,
 *   execLauncher?: (exePath: string, args: string[]) => void,
 * }} [options]
 */
export async function launchIdeWithCdp(options = {}) {
  const cdpHost = options.cdpHost || '127.0.0.1';
  const cdpPort = Number(options.cdpPort) || 9000;

  let cdpAlive = false;
  if (typeof options.checkCdp === 'function') {
    cdpAlive = Boolean(await options.checkCdp());
  } else {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    try {
      const res = await fetch(`http://${cdpHost}:${cdpPort}/json`, { signal: controller.signal });
      cdpAlive = res.ok;
    } catch {
      cdpAlive = false;
    } finally {
      clearTimeout(timer);
    }
  }

  if (cdpAlive) {
    return { ok: true, launched: false, alreadyRunning: true, cdpPort };
  }

  const exePath = options.ideExecutable || findIdeExecutable();
  if (!exePath) {
    return {
      ok: false,
      launched: false,
      alreadyRunning: false,
      error: 'Antigravity IDE executable not found.',
    };
  }

  const args = [];
  if (typeof options.workspacePath === 'string' && options.workspacePath.trim() && fs.existsSync(options.workspacePath.trim())) {
    args.push(options.workspacePath.trim());
  }
  args.push(`--remote-debugging-port=${cdpPort}`);

  if (typeof options.execLauncher === 'function') {
    options.execLauncher(exePath, args);
  } else {
    const child = spawn(exePath, args, {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    });
    child.unref();
  }

  return { ok: true, launched: true, alreadyRunning: false, executable: exePath, cdpPort };
}
