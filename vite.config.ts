import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    open: true,
    proxy: { '/api/mc': { target: 'http://localhost:5174', changeOrigin: true } }
  },
  build: { target: 'es2022', outDir: 'dist' }
});
