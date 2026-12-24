import { defineConfig } from 'vite';
import { CLIENT_PORT } from './shared/config.ts';

export default defineConfig({
  server: { port: CLIENT_PORT, strictPort: true, host: true },
  preview: { port: CLIENT_PORT, strictPort: true, host: true },
  build: { target: 'es2023', chunkSizeWarningLimit: 4000 },
});
