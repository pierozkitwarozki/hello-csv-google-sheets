import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  root: resolve('tests/browser'),
  server: {
    host: '127.0.0.1',
    port: 4894,
    strictPort: true,
    fs: { allow: [process.cwd()] },
  },
});
