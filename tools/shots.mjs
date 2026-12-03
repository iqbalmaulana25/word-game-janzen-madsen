// Take the game's screenshots: serve game/ on a local port, open each ?shot=
// scene in headless Chromium at 1280x720, wait for window.__shotReady, and save
// the PNG into screenshots/. Run: node tools/shots.mjs
import { chromium } from '/home/hatch/shorts/agen-detektif-emu/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..');
const shots = [
  { name: '1-start.jpg', query: '?shot=start' },
  { name: '2-play.jpg', query: '?shot=play' },
  { name: '3-chain.jpg', query: '?shot=chain' },
  { name: '4-end.jpg', query: '?shot=end' },
];

const server = spawn(process.execPath, ['serve.ts'], { cwd: repo, stdio: 'pipe' });
await new Promise((resolve) => {
  server.stdout.on('data', (chunk) => {
    if (String(chunk).includes('8080')) resolve();
  });
  setTimeout(resolve, 5000);
});

const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
try {
  for (const shot of shots) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('console', (msg) => { if (msg.type() === 'error') console.log(`[${shot.name}] console error:`, msg.text()); });
    page.on('pageerror', (err) => console.log(`[${shot.name}] page error:`, String(err)));
    await page.goto(`http://localhost:8080/${shot.query}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__shotReady === true, { timeout: 15000 });
    await page.screenshot({ path: join(repo, 'screenshots', shot.name), type: 'jpeg', quality: 82 });
    console.log(`saved screenshots/${shot.name}`);
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}
