import { defineConfig } from '@playwright/test';
import baseConfig from './playwright.config.js';

export default defineConfig({
  ...baseConfig,
  testDir: './tests/pages',
  use: { ...baseConfig.use, baseURL: 'http://localhost:4174/PokeAtlas/' },
  webServer: {
    command: 'node tests/pages/server.mjs',
    url: 'http://localhost:4174/PokeAtlas/',
    reuseExistingServer: false,
  },
});
