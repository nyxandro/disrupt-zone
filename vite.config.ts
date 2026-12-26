import { createHash } from 'node:crypto';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import { CLIENT_PORT } from './shared/config.ts';

/** Отпечаток общего кода: страница и сервер собираются по отдельности, а сойтись он обязан (см. shared/build.ts). */
const stamp = createHash('sha256');
for (const file of globSync('shared/**/*.ts', { cwd: import.meta.dirname }).sort()) stamp.update(file).update(readFileSync(join(import.meta.dirname, file)));

export default defineConfig({
  define: { __SHARED_STAMP__: JSON.stringify(stamp.digest('hex').slice(0, 12)) },
  server: { port: CLIENT_PORT, strictPort: true, host: true },
  preview: { port: CLIENT_PORT, strictPort: true, host: true },
  build: { target: 'es2023', chunkSizeWarningLimit: 4000 },
});
