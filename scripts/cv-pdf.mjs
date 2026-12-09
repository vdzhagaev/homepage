// pnpm cv:pdf — build the site, serve dist/ locally and print /cv/ and /ru/cv/
// to public/cv.pdf and public/cv-ru.pdf with headless Chromium (print stylesheet
// in src/styles/cv.css). The PDFs are also copied into dist/.
import { copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, run, serve } from './lib/serve.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));

if (!process.argv.includes('--no-build')) await run(process.execPath, [at('scripts/astro.mjs'), 'build'], { cwd: root });

const server = await serve(at('dist'));
try {
  for (const [page, out] of [
    ['/cv/', 'cv.pdf'],
    ['/ru/cv/', 'cv-ru.pdf'],
  ]) {
    await chromium([`--print-to-pdf=${at(`public/${out}`)}`, '--no-pdf-header-footer'], server.url + page);
    await copyFile(at(`public/${out}`), at(`dist/${out}`));
    console.log(`wrote public/${out}`);
  }
} finally {
  await server.close();
}
