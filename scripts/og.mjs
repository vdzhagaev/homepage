// pnpm og — render the 1200×630 link-preview images public/og.png and
// public/og-ru.png from scripts/og.html with headless Chromium.
import { fileURLToPath } from 'node:url';
import { chromium, serve } from './lib/serve.mjs';

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));

// Serve the project root so the template can load the self-hosted fonts from node_modules.
const server = await serve(at('.'));
try {
  for (const [lang, out] of [
    ['en', 'og.png'],
    ['ru', 'og-ru.png'],
  ]) {
    await chromium(['--window-size=1200,630', `--screenshot=${at(`public/${out}`)}`], `${server.url}/scripts/og.html?lang=${lang}`);
    console.log(`wrote public/${out}`);
  }
} finally {
  await server.close();
}
