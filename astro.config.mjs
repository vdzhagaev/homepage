// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://vdzhagaev.tech',
  output: 'static',
  // Keep source whitespace: compression glued words to inline tags across line breaks.
  compressHTML: false,
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  // Case links prefetch on hover (data-astro-prefetch), so the "open" transition is usually instant.
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
