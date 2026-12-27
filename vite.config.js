import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    port: 5890,
    open: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'es2022',
  },
});
