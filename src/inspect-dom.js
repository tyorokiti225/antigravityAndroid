import { CdpClient } from './cdp-client.js';
import { loadConfig } from './config.js';
import { buildInspectDomScript } from './selectors.js';

async function main() {
  let cdpHost = '127.0.0.1';
  let cdpPort = 9000;
  let targetUrlHints = [
    'extensionView=true',
    'hostVariant=antigravity',
    'workbench',
    'antigravity',
    'index.html',
  ];

  try {
    const cfg = loadConfig();
    cdpHost = cfg.cdpHost;
    cdpPort = cfg.cdpPort;
    targetUrlHints = cfg.targetUrlHints;
  } catch {
    // Allow running inspect-dom even before password is configured
    if (process.env.CDP_HOST) cdpHost = process.env.CDP_HOST;
    if (process.env.CDP_PORT) cdpPort = Number(process.env.CDP_PORT);
  }

  const client = new CdpClient({ cdpHost, cdpPort, targetUrlHints });

  try {
    const targets = await client.listTargets();
    console.log(`=== CDP Targets (${cdpHost}:${cdpPort}) ===`);
    for (const t of targets) {
      console.log(`- [${t.type}] ${t.title || '(no title)'} -> ${t.url}`);
    }

    await client.connect();
    console.log('\n=== Connected Target ===');
    console.log(JSON.stringify(client.getStatus(), null, 2));

    const expr = buildInspectDomScript();
    const ids = Array.from(client.contexts.keys());
    console.log(`\n=== Inspecting ${ids.length} Execution Context(s) ===`);

    for (const id of ids) {
      try {
        const result = await client.evaluate(expr, { contextId: id });
        console.log(`\n--- Context ${id} ---`);
        console.log(JSON.stringify(result, null, 2));
      } catch (err) {
        console.log(`\n--- Context ${id} (failed: ${err.message}) ---`);
      }
    }
  } catch (err) {
    console.error(`Failed to inspect IDE DOM at http://${cdpHost}:${cdpPort}: ${err.message}`);
    console.error('Make sure Antigravity IDE is running with --remote-debugging-port=9000');
    process.exitCode = 1;
  } finally {
    client.close();
  }
}

main();
