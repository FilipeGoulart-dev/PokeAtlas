import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  checkForAppUpdate,
  compareEntryAssets,
  currentEntryAsset,
  dataVersionOf,
  extractEntryAsset,
  servedIndexUrl,
} from '../src/appUpdate.js';
import release from '../src/data/pue-release.json' with { type: 'json' };

const PROD_HTML = `<!doctype html><html><head>
<script type="module" crossorigin src="/PokeAtlas/assets/index-AAA111.js"></script>
<link rel="stylesheet" crossorigin href="/PokeAtlas/assets/index-BBB222.css">
</head><body><div id="root"></div></body></html>`;

const HELPER = '/PokeAtlas/assets/preload-helper-gC8tmN40.js';
const MAIN_OLD = '/PokeAtlas/assets/main-0NsE2Lux.js';
const MAIN_NEW = '/PokeAtlas/assets/main-Cv_PsRD9.js';
const multiModuleHtml = (main) => `<!doctype html><html><head>
<script type="module" crossorigin src="${HELPER}"></script>
<script type="module" crossorigin src="${main}"></script>
</head><body><div id="root"></div></body></html>`;

const DEV_HTML = `<!doctype html><html><body>
<script type="module" src="/src/main.jsx"></script>
</body></html>`;

function fakeDoc(src) {
  const srcs = src == null ? [] : Array.isArray(src) ? src : [src];
  return {
    querySelectorAll: () => srcs.map((value) => ({ getAttribute: () => value })),
  };
}

test('extrai o asset de entrada do index servido (produção e dev)', () => {
  assert.equal(extractEntryAsset(PROD_HTML), '/PokeAtlas/assets/index-AAA111.js');
  assert.equal(extractEntryAsset(DEV_HTML), '/src/main.jsx');
  assert.equal(extractEntryAsset('<html><body>sem script</body></html>'), null);
  assert.equal(extractEntryAsset(null), null);
});

test('lê o asset de entrada do documento carregado', () => {
  assert.equal(
    currentEntryAsset(fakeDoc('/PokeAtlas/assets/index-AAA111.js')),
    '/PokeAtlas/assets/index-AAA111.js',
  );
  assert.equal(currentEntryAsset(fakeDoc(null)), null);
  assert.equal(currentEntryAsset(null), null);
  // Em dev, o cliente HMR do Vite também é um script module: a entrada
  // de verdade (main.jsx) tem preferência sobre ele.
  assert.equal(
    currentEntryAsset(fakeDoc(['/@vite/client', '/src/main.jsx'])),
    '/src/main.jsx',
  );
});

test('compara builds ignorando origem e query', () => {
  assert.equal(
    compareEntryAssets('/PokeAtlas/assets/index-AAA111.js', '/PokeAtlas/assets/index-AAA111.js'),
    'current',
  );
  assert.equal(
    compareEntryAssets(
      'https://filipegoulart-dev.github.io/PokeAtlas/assets/index-AAA111.js',
      '/PokeAtlas/assets/index-AAA111.js?x=1',
    ),
    'current',
  );
  assert.equal(
    compareEntryAssets('/PokeAtlas/assets/index-AAA111.js', '/PokeAtlas/assets/index-CCC333.js'),
    'update',
  );
  assert.equal(compareEntryAssets(null, '/PokeAtlas/assets/index-AAA111.js'), 'unknown');
  assert.equal(compareEntryAssets('/PokeAtlas/assets/index-AAA111.js', null), 'unknown');
});

test('a URL de conferência leva carimbo anti-cache e respeita a base', () => {
  assert.equal(
    servedIndexUrl('/PokeAtlas/', 123),
    '/PokeAtlas/index.html?buscar-atualizacao=123',
  );
  assert.equal(
    servedIndexUrl('/PokeAtlas/preview/pr-123/', 9),
    '/PokeAtlas/preview/pr-123/index.html?buscar-atualizacao=9',
  );
});

test('versão dos dados vigente é o maior selo do pue-release.json', () => {
  assert.equal(dataVersionOf(release), '1.4.0c');
  assert.equal(
    dataVersionOf({ movesItemsVersion: '1.4.0', leadersVersion: '1.4.0b', currentVersion: '1.4.0a' }),
    '1.4.0b',
  );
  assert.equal(
    dataVersionOf({ movesItemsVersion: '1.0.9', leadersVersion: '1.0.14', currentVersion: '1.0.11' }),
    '1.0.14',
  );
  assert.equal(dataVersionOf({}), null);
});

test('checkForAppUpdate: mesmo build servido → current, com fetch no-store', async () => {
  const calls = [];
  const result = await checkForAppUpdate({
    fetchFn: async (url, options) => {
      calls.push([url, options]);
      return { ok: true, text: async () => PROD_HTML };
    },
    doc: fakeDoc('/PokeAtlas/assets/index-AAA111.js'),
    baseUrl: '/PokeAtlas/',
    now: 42,
  });
  assert.equal(result.status, 'current');
  assert.deepEqual(calls, [['/PokeAtlas/index.html?buscar-atualizacao=42', { cache: 'no-store' }]]);
});

test('checkForAppUpdate: build servido diferente → update', async () => {
  const result = await checkForAppUpdate({
    fetchFn: async () => ({ ok: true, text: async () => PROD_HTML }),
    doc: fakeDoc('/PokeAtlas/assets/index-VELHO0.js'),
    baseUrl: '/PokeAtlas/',
  });
  assert.equal(result.status, 'update');
});

test('checkForAppUpdate: falha de rede ou HTTP vira error, sem lançar', async () => {
  const offline = await checkForAppUpdate({
    fetchFn: async () => {
      throw new Error('offline');
    },
    doc: fakeDoc('/PokeAtlas/assets/index-AAA111.js'),
    baseUrl: '/PokeAtlas/',
  });
  assert.equal(offline.status, 'error');
  const httpError = await checkForAppUpdate({
    fetchFn: async () => ({ ok: false, text: async () => '' }),
    doc: fakeDoc('/PokeAtlas/assets/index-AAA111.js'),
    baseUrl: '/PokeAtlas/',
  });
  assert.equal(httpError.status, 'error');
});

test('o botão fica no menu lateral, abaixo de "Sobre o projeto"', () => {
  const main = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
  const aboutAt = main.indexOf('Sobre o projeto');
  const buttonAt = main.indexOf('<UpdateCheckButton />');
  assert.ok(aboutAt > -1, 'main.jsx deve manter o item "Sobre o projeto"');
  assert.ok(buttonAt > aboutAt, 'UpdateCheckButton deve vir depois de "Sobre o projeto"');
  const component = readFileSync(
    new URL('../src/components/UpdateCheckButton.jsx', import.meta.url),
    'utf8',
  );
  assert.match(component, /Buscar atualizações/);
  assert.match(component, /Você está na versão mais recente/);
  assert.match(component, /Atualização disponível/);
  assert.match(component, /Recarregar para atualizar/);
});

test('reconhece main atual mesmo com helper estável antes dele (regressão dos HTMLs emitidos)', async () => {
  assert.equal(extractEntryAsset(multiModuleHtml(MAIN_NEW)), MAIN_NEW);
  assert.equal(currentEntryAsset(fakeDoc([HELPER, MAIN_OLD])), MAIN_OLD);
  for (const [servedMain, status] of [[MAIN_NEW, 'update'], [MAIN_OLD, 'current']]) {
    const result = await checkForAppUpdate({
      doc: fakeDoc([HELPER, MAIN_OLD]),
      fetchFn: async () => ({ ok: true, text: async () => multiModuleHtml(servedMain) }),
      baseUrl: '/PokeAtlas/',
    });
    assert.deepEqual(result, { status, current: MAIN_OLD, served: servedMain });
  }
  assert.equal(
    currentEntryAsset(fakeDoc([HELPER, '/PokeAtlas/assets/index-LEGACY.js', MAIN_NEW])),
    MAIN_NEW,
  );
  assert.equal(
    currentEntryAsset(fakeDoc([HELPER, '/PokeAtlas/assets/index-LEGACY.js'])),
    '/PokeAtlas/assets/index-LEGACY.js',
  );
});

test('não identifica helper ou módulos desconhecidos como versão atual', async () => {
  const unknown = '<script type="module" src="/PokeAtlas/assets/preload-helper-gC8tmN40.js"></script>';
  assert.equal(extractEntryAsset(unknown), null);
  assert.equal(currentEntryAsset(fakeDoc([HELPER, '/@vite/client'])), null);
  const result = await checkForAppUpdate({
    doc: fakeDoc([HELPER, MAIN_OLD]),
    fetchFn: async () => ({ ok: true, text: async () => unknown }),
    baseUrl: '/PokeAtlas/',
  });
  assert.deepEqual(result, { status: 'error', current: MAIN_OLD, served: null });
});
