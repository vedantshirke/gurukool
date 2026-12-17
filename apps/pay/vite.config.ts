import { defineConfig } from 'vite';

// The parent pages (spec 102): a static site on Cloudflare Pages. public/_redirects sends /f/* and /r/* to index.html.
export default defineConfig({
  build: { target: 'es2020', sourcemap: false },
  server: { port: 5174 },
});
