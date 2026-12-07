import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_WORKSPACE_ROOT = 'C:\\';

const DEFAULT_CONFIG = {
  host: '0.0.0.0',
  port: 3563,
  cdpHost: '127.0.0.1',
  cdpPort: 9000,
  password: '',
  pollIntervalMs: 500,
  sessionTtlMs: 86400000,
  workspaceRoot: DEFAULT_WORKSPACE_ROOT,
  targetUrlHints: ['extensionView=true', 'hostVariant=antigravity', 'workbench', 'antigravity', 'index.html'],
};

const PLACEHOLDER_PASSWORDS = new Set(['', 'CHANGE_ME_STRONG_PASSWORD']);

/**
 * Parse a positive integer value with explicit validation.
 * @param {unknown} value
 * @param {string} fieldName
 * @param {{ min?: number, max?: number }} [bounds]
 * @returns {number}
 */
function parsePositiveInt(value, fieldName, { min = 1, max = Number.MAX_SAFE_INTEGER } = {}) {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw new Error(`Invalid configuration "${fieldName}": expected integer between ${min} and ${max}, got ${value}`);
  }
  return num;
}

/**
 * Persist an updated workspaceRoot value into config.json when the file exists.
 * @param {string | null | undefined} configPath
 * @param {string} nextRoot
 * @returns {boolean} true if written to disk
 */
export function persistWorkspaceRoot(configPath, nextRoot) {
  if (!configPath || typeof configPath !== 'string') return false;
  if (!fs.existsSync(configPath)) return false;

  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Config root must be a JSON object.');
  }
  parsed.workspaceRoot = nextRoot;
  fs.writeFileSync(configPath, `${JSON.stringify(parsed, null, 2)}\n`, 'utf8');
  return true;
}

/**
 * Load and validate bridge server configuration from config file and environment variables.
 * @param {{ configPath?: string, env?: NodeJS.ProcessEnv, cwd?: string }} [options]
 * @returns {object}
 */
export function loadConfig(options = {}) {
  const cwd = options.cwd ?? process.cwd();
  const env = options.env ?? process.env;
  const configPath = options.configPath
    ? path.resolve(cwd, options.configPath)
    : path.resolve(cwd, 'config.json');

  let fileConfig = {};
  if (fs.existsSync(configPath)) {
    const raw = fs.readFileSync(configPath, 'utf8');
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Config root must be a JSON object.');
      }
      fileConfig = parsed;
    } catch (err) {
      throw new Error(`Failed to parse config file (${configPath}): ${err.message}`);
    }
  } else if (options.configPath) {
    throw new Error(`Config file not found: ${configPath}`);
  }

  const merged = {
    ...DEFAULT_CONFIG,
    ...fileConfig,
  };

  if (env.BRIDGE_HOST) merged.host = env.BRIDGE_HOST;
  if (env.BRIDGE_PORT) merged.port = Number(env.BRIDGE_PORT);
  if (env.CDP_HOST) merged.cdpHost = env.CDP_HOST;
  if (env.CDP_PORT) merged.cdpPort = Number(env.CDP_PORT);
  if (env.BRIDGE_PASSWORD !== undefined) merged.password = env.BRIDGE_PASSWORD;
  if (env.POLL_INTERVAL_MS) merged.pollIntervalMs = Number(env.POLL_INTERVAL_MS);
  if (env.SESSION_TTL_MS) merged.sessionTtlMs = Number(env.SESSION_TTL_MS);
  if (env.WORKSPACE_ROOT) merged.workspaceRoot = env.WORKSPACE_ROOT;

  if (typeof merged.host !== 'string' || merged.host.trim() === '') {
    throw new Error('Invalid configuration "host": must be a non-empty string.');
  }
  if (typeof merged.cdpHost !== 'string' || merged.cdpHost.trim() === '') {
    throw new Error('Invalid configuration "cdpHost": must be a non-empty string.');
  }

  merged.port = parsePositiveInt(merged.port, 'port', { min: 1, max: 65535 });
  merged.cdpPort = parsePositiveInt(merged.cdpPort, 'cdpPort', { min: 1, max: 65535 });
  merged.pollIntervalMs = parsePositiveInt(merged.pollIntervalMs, 'pollIntervalMs', { min: 100, max: 60000 });
  merged.sessionTtlMs = parsePositiveInt(merged.sessionTtlMs, 'sessionTtlMs', { min: 1000 });

  if (typeof merged.password !== 'string' || PLACEHOLDER_PASSWORDS.has(merged.password.trim())) {
    throw new Error(
      'Invalid configuration "password": set a non-empty password in config.json or BRIDGE_PASSWORD env var.'
    );
  }

  if (!Array.isArray(merged.targetUrlHints)) {
    throw new Error('Invalid configuration "targetUrlHints": must be an array of strings.');
  }
  merged.targetUrlHints = merged.targetUrlHints.map((v) => String(v)).filter(Boolean);
  merged.configPath = configPath;

  return merged;
}
