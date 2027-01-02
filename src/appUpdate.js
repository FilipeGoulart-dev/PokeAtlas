// Lógica pura do botão "Buscar atualizações" (menu lateral, abaixo de
// "Sobre o projeto"). Fica separada do componente para ser testada sem
// navegador, no mesmo espírito de src/pwa.js.
//
// O site é estático (GitHub Pages): não existe API de versão para
// consultar. A conferência compara o asset de entrada (o <script
// type="module"> do index.html) do build que está RODANDO nesta aba com
// o do index.html SERVIDO agora, buscado sem cache. Se o hash do asset
// servido for outro, um deploy novo aconteceu desde que a aba abriu —
// recarregar aplica a versão nova. Se for o mesmo, a aba já está na
// versão mais recente que o servidor tem.

// Compara só o caminho do asset: origem e query não fazem parte da
// identidade do build.
export function normalizeAssetPath(src) {
  if (!src) return null;
  try {
    return new URL(src, 'https://pokeatlas.invalid').pathname;
  } catch {
    return String(src).split(/[?#]/)[0];
  }
}

// Escolhe, entre os scripts module de uma página, o que é a entrada do
// app: em produção o bundle (assets/main-*.js, ou assets/index-*.js nos
// builds antigos); em dev o main.jsx (o Vite também traz o cliente HMR).
// Um helper ou outro módulo desconhecido nunca identifica o build do app.
export function pickEntryAsset(srcs) {
  return (
    srcs.find((src) => /\/assets\/main-[^/]+\.js$/.test(normalizeAssetPath(src) ?? '')) ??
    srcs.find((src) => /\/assets\/index-[^/]+\.js$/.test(normalizeAssetPath(src) ?? '')) ??
    srcs.find((src) => (normalizeAssetPath(src) ?? '').endsWith('/src/main.jsx')) ??
    null
  );
}

// Extrai o src do script de entrada de um index.html (string).
export function extractEntryAsset(html) {
  if (typeof html !== 'string') return null;
  const tags = html.match(/<script\b[^>]*>/gi) ?? [];
  const srcs = [];
  for (const tag of tags) {
    if (!/type\s*=\s*["']module["']/i.test(tag)) continue;
    const src = tag.match(/src\s*=\s*["']([^"']+)["']/i)?.[1];
    if (src) srcs.push(src);
  }
  return pickEntryAsset(srcs);
}

// O asset de entrada do documento já carregado nesta aba.
export function currentEntryAsset(doc) {
  const scripts = doc?.querySelectorAll?.('script[type="module"][src]') ?? [];
  const srcs = [];
  for (const script of scripts) {
    const src = script.getAttribute?.('src');
    if (src) srcs.push(src);
  }
  return pickEntryAsset(srcs);
}

// 'current' (mesmo build), 'update' (build servido é outro) ou
// 'unknown' (faltou um dos lados — quem chama trata como erro amigável).
export function compareEntryAssets(currentSrc, servedSrc) {
  const current = normalizeAssetPath(currentSrc);
  const served = normalizeAssetPath(servedSrc);
  if (!current || !served) return 'unknown';
  return current === served ? 'current' : 'update';
}

// URL do index servido com carimbo anti-cache: além do fetch no-store,
// a query diferente impede o service worker de responder com o index do
// precache antigo (o Workbox só ignora parâmetros utm_*/fbclid ao casar
// URLs do precache).
export function servedIndexUrl(baseUrl, now) {
  const base = baseUrl ? (baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`) : '/';
  return `${base}index.html?buscar-atualizacao=${now}`;
}

// A versão dos dados do jogo vigente: o maior selo de versão entre os
// conjuntos conferidos em src/data/pue-release.json (hoje 1.0.15).
export function dataVersionOf(release) {
  const candidates = [release?.movesItemsVersion, release?.leadersVersion, release?.currentVersion]
    .filter((value) => typeof value === 'string' && /^\d+\.\d+\.\d+[a-z]?$/.test(value));
  if (!candidates.length) return null;
  // Hotfixes do jogo trazem sufixo de letra (1.4.0b): o sufixo desempata
  // depois dos três números, e a versão sem sufixo vem antes da com sufixo.
  const parts = (value) => {
    const match = /^(\d+)\.(\d+)\.(\d+)([a-z]?)$/.exec(value);
    return { nums: [Number(match[1]), Number(match[2]), Number(match[3])], suffix: match[4] };
  };
  return candidates.sort((a, b) => {
    const pa = parts(a);
    const pb = parts(b);
    for (let i = 0; i < 3; i += 1) {
      if (pa.nums[i] !== pb.nums[i]) return pa.nums[i] - pb.nums[i];
    }
    if (pa.suffix === pb.suffix) return 0;
    if (!pa.suffix) return -1;
    if (!pb.suffix) return 1;
    return pa.suffix < pb.suffix ? -1 : 1;
  })[candidates.length - 1];
}

// Confere se há versão nova do site. Nunca lança: qualquer falha de
// rede ou de leitura vira { status: 'error' } para a interface mostrar
// a mensagem amigável.
export async function checkForAppUpdate({ fetchFn, doc, baseUrl, now = Date.now() }) {
  const current = currentEntryAsset(doc);
  let served = null;
  try {
    const response = await fetchFn(servedIndexUrl(baseUrl, now), { cache: 'no-store' });
    if (!response?.ok) return { status: 'error', current, served };
    served = extractEntryAsset(await response.text());
  } catch {
    return { status: 'error', current, served };
  }
  const status = compareEntryAssets(current, served);
  return { status: status === 'unknown' ? 'error' : status, current, served };
}
