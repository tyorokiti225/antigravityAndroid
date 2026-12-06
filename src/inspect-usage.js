import { CdpClient } from './cdp-client.js';
import { loadConfig } from './config.js';
import {
  buildClickViewUsageScript,
  buildCloseModelMenuScript,
  buildOpenModelMenuScript,
  buildReadUsageScript,
} from './selectors.js';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  let cdpHost = '127.0.0.1';
  let cdpPort = 9000;
  let targetUrlHints = ['extensionView=true', 'hostVariant=antigravity', 'workbench', 'antigravity'];

  try {
    const cfg = loadConfig();
    cdpHost = cfg.cdpHost;
    cdpPort = cfg.cdpPort;
    targetUrlHints = cfg.targetUrlHints;
  } catch {}

  const client = new CdpClient({ cdpHost, cdpPort, targetUrlHints });
  try {
    const beforeTargets = await client.listTargets();
    console.log(`=== Targets BEFORE View Usage (${beforeTargets.length}) ===`);
    for (const t of beforeTargets) {
      console.log(`- [${t.type}] ${t.title || '(no title)'} -> ${t.url}`);
    }

    await client.connect();
    console.log('\nConnected:', client.getStatus().targetUrl);

    const opened = await client.evaluate(buildOpenModelMenuScript());
    console.log('Open model menu:', JSON.stringify(opened));
    await sleep(250);

    const clicked = await client.evaluate(buildClickViewUsageScript());
    console.log('Click View Usage:', JSON.stringify(clicked));
    await sleep(1500);

    const chatRead = await client.evaluate(buildReadUsageScript());
    console.log('\n=== Chat iframe buildReadUsageScript() ===');
    console.log(JSON.stringify(chatRead, null, 2));

    const chatDialogs = await client.evaluate(`(() => {
      const nodes = Array.from(document.querySelectorAll('[role="dialog"], [role="alertdialog"], [data-testid*="usage" i], [data-testid*="quota" i]'));
      return nodes.map((n) => ({
        tag: n.tagName.toLowerCase(),
        role: n.getAttribute('role'),
        testId: n.getAttribute('data-testid'),
        text: (n.innerText || n.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 300),
      }));
    })()`);
    console.log('\n=== Chat iframe dialog/usage nodes ===');
    console.log(JSON.stringify(chatDialogs, null, 2));

    const afterTargets = await client.listTargets();
    console.log(`\n=== Targets AFTER View Usage (${afterTargets.length}) ===`);
    for (const t of afterTargets) {
      console.log(`- [${t.type}] ${t.title || '(no title)'} -> ${t.url}`);
    }

    // Check all other targets for usage keywords
    for (const t of afterTargets) {
      if (!t.webSocketDebuggerUrl || String(t.url || '').startsWith('devtools://')) continue;
      if (t.id === client.targetInfo?.id) continue;
      const probe = new CdpClient({ cdpHost, cdpPort, requestTimeoutMs: 2500 });
      try {
        await probe.openWebSocket(t.webSocketDebuggerUrl);
        await probe.sendCommand('Runtime.enable');
        await sleep(120);
        const ids = Array.from(probe.contexts.keys());
        for (const id of ids.length ? ids : [undefined]) {
          try {
            const snippet = await probe.evaluate(
              `(() => {
                const txt = (document.body?.innerText || '').trim();
                const lines = txt.split(/\\r?\\n+/).map((l) => l.trim()).filter((l) => /usage|quota|limit|weekly|hour|gemini|%/i.test(l));
                return { url: location.href, matchedLines: lines.slice(0, 25) };
              })()`,
              { contextId: id }
            );
            if (snippet && snippet.matchedLines && snippet.matchedLines.length > 0) {
              console.log(`\n=== Matched lines in target [${t.type}] ${t.title} ===`);
              console.log(JSON.stringify(snippet, null, 2));
            }
          } catch {}
        }
      } catch {} finally {
        probe.close();
      }
    }

    await client.evaluate(buildCloseModelMenuScript()).catch(() => {});
  } finally {
    client.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
