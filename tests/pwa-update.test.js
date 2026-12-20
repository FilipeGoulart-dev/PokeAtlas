import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const viteConfig = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');
const mainSource = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');

// Contexto: o service worker novo ficava em "waiting" porque skipWaiting e
// clientsClaim não estavam declarados. O site publicado seguia servindo o
// index.html e os chunks antigos do precache, e parecia "não carregar" as
// mudanças. Estes testes travam a configuração que corrigiu o problema.

test('o service worker assume o controle na atualização (skipWaiting + clientsClaim)', () => {
  assert.match(
    viteConfig,
    /skipWaiting:\s*true/,
    'workbox.skipWaiting precisa ser true: sem isso o SW novo fica em waiting',
  );
  assert.match(
    viteConfig,
    /clientsClaim:\s*true/,
    'workbox.clientsClaim precisa ser true: sem isso o SW novo não controla as abas abertas',
  );
});

test('o registro do PWA é manual e imediato, com checagem periódica de versão', () => {
  assert.match(mainSource, /registerSW\(\s*\{/, 'main.jsx deve registrar o service worker');
  assert.match(mainSource, /immediate:\s*true/, 'o registro precisa ser imediato');
  assert.match(
    mainSource,
    /registration\.update\(\)/,
    'o registro deve procurar versão nova periodicamente (abas abertas por muito tempo)',
  );
});

test('o build expõe um carimbo de versão para conferir o que o navegador carregou', () => {
  assert.match(
    viteConfig,
    /__BUILD_STAMP__/,
    'vite.config.js deve definir __BUILD_STAMP__ para o rodapé',
  );
  assert.match(mainSource, /__BUILD_STAMP__/, 'main.jsx deve exibir o carimbo do build no rodapé');
});

test('o precache limpa caches de versões anteriores', () => {
  assert.match(viteConfig, /globPatterns/, 'globPatterns do precache precisa continuar definido');
  // cleanupOutdatedCaches é injetado por padrão pelo generateSW do Workbox;
  // aqui garantimos que o build não o desativa.
  assert.doesNotMatch(
    viteConfig,
    /cleanupOutdatedCaches:\s*false/,
    'cleanupOutdatedCaches não deve ser desativado',
  );
});

test('o service worker da produção não intercepta a navegação dos previews de PR', () => {
  assert.match(viteConfig, /navigateFallbackDenylist:\s*\[\/\^\\\/PokeAtlas\\\/preview/);
  assert.match(viteConfig, /disable:\s*isPreviewBuild/);
  assert.match(mainSource, /import\.meta\.env\.BASE_URL === '\/PokeAtlas\/'/);
});

test('o cache de artes é restrito à origem e aos caminhos da produção', () => {
  assert.match(viteConfig, /url\.origin === self\.location\.origin/);
  assert.match(viteConfig, /\^\\\/PokeAtlas\\\/\(\?:pokemon\|art\)\\\//);
});

test('nova versão avisa com botão de recarregar em vez de recarregar sozinha', () => {
  assert.match(mainSource, /onNeedReload\(\)/, 'main.jsx deve tratar onNeedReload');
  assert.match(mainSource, /PWA_UPDATE_EVENT/, 'o aviso de atualização deve ser disparado');
  assert.match(mainSource, /onOfflineReady\(\)/, 'main.jsx deve tratar onOfflineReady');
  const prompts = readFileSync(
    new URL('../src/components/PwaPrompts.jsx', import.meta.url),
    'utf8',
  );
  assert.match(prompts, /Nova versão do PokéAtlas disponível/);
  assert.match(prompts, /Recarregar/);
  assert.match(prompts, /beforeinstallprompt/, 'o convite de instalação deve ser capturado');
  assert.match(prompts, /Instalar o PokéAtlas/);
});

test('sprites externos têm cache oportunista com expiração', () => {
  assert.match(viteConfig, /assets\.pokestats\.gg/);
  assert.match(viteConfig, /pokeatlas-sprites-externos/);
  assert.match(viteConfig, /statuses: \[0, 200\]/, 'respostas opacas do CDN precisam entrar');
  assert.match(viteConfig, /maxAgeSeconds/, 'cache de sprites externos precisa expirar');
});

test('manifest é completo e preso ao escopo de produção', () => {
  assert.match(viteConfig, /id: '\/PokeAtlas\/'/);
  assert.match(viteConfig, /display: 'standalone'/);
  assert.match(viteConfig, /maskable-512\.png/);
  assert.match(viteConfig, /shortcuts:/);
  assert.match(viteConfig, /url: '\/PokeAtlas\/#map'/);
});

// Se um dist/ existir localmente, confere que o SW gerado realmente carrega os
// dois flags — é o artefato que vai para o GitHub Pages.
const swPath = new URL('../dist/sw.js', import.meta.url);
if (existsSync(swPath)) {
  test('o sw.js gerado contém skipWaiting() e clientsClaim()', () => {
    const sw = readFileSync(swPath, 'utf8');
    assert.match(sw, /self\.skipWaiting\(\)/, 'sw.js gerado sem self.skipWaiting()');
    assert.match(sw, /\.clientsClaim\(\)/, 'sw.js gerado sem clientsClaim()');
  });

  test('o sw.js gerado exclui previews da navegação em cache', () => {
    const sw = readFileSync(swPath, 'utf8');
    assert.match(sw, /denylist:\[\/\^\\\/PokeAtlas\\\/preview/);
  });
}
