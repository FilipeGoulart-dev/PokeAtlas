import { defineConfig } from '@playwright/test';
import chromium from '@sparticuz/chromium';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
// Lambda Chromium keeps browser testing reproducible without a separate download.
const libs = path.resolve('.cache/chromium-libs');
if (process.platform === 'linux' && !existsSync(`${libs}/lib/libnspr4.so`)) {
  mkdirSync(libs, { recursive: true });
  writeFileSync(
    `${libs}/al2023.tar`,
    brotliDecompressSync(readFileSync('node_modules/@sparticuz/chromium/bin/al2023.tar.br')),
  );
  execFileSync('tar', ['xf', `${libs}/al2023.tar`, '-C', libs]);
}
export default defineConfig({
  // 60 s por teste: com o servidor de desenvolvimento frio, o primeiro
  // carregamento de páginas sob demanda (mapa, diálogos) pode consumir boa
  // parte dos 30 s padrão sem nenhuma asserção falhar.
  timeout: 60000,
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    viewport: { width: 1440, height: 1000 },
    launchOptions: {
      executablePath: await chromium.executablePath(),
      args: chromium.args,
      env: { ...process.env, LD_LIBRARY_PATH: `${libs}/lib:${process.env.LD_LIBRARY_PATH || ''}` },
    },
  },
  webServer: {
    command: 'npm run dev -- --port 5173',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
});
