import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { readGifInfo, fitToCanvas, CANVAS } from '../scripts/fetch-sprites.mjs';

const manifest = JSON.parse(
  readFileSync(new URL('../src/data/sprite-manifest.json', import.meta.url)),
);
const entries = Object.entries(manifest);
const pokemon = JSON.parse(readFileSync(new URL('../src/data/pokemon.json', import.meta.url)));

test('sprite manifest covers every Pokémon the app already ships', () => {
  for (const p of pokemon.filter((p) => !p.referenceOnly)) {
    assert.ok(manifest[p.id], `manifesto sem entrada para #${p.id}`);
    assert.ok(existsSync(`public/pokemon/${p.id}.gif`), `GIF ausente para #${p.id}`);
  }
});

test('every manifest entry points to a real animated GIF with more than one frame', () => {
  for (const [id, entry] of entries) {
    assert.ok(existsSync(`public/${entry.file}`), `arquivo ${entry.file} não existe (#${id})`);
    const info = readGifInfo(readFileSync(`public/${entry.file}`));
    assert.ok(info, `#${id} não é um GIF válido`);
    assert.equal(info.width, entry.width, `largura divergente em #${id}`);
    assert.equal(info.height, entry.height, `altura divergente em #${id}`);
    assert.equal(info.frames, entry.frames, `quadros divergentes em #${id}`);
    assert.ok(entry.frames > 1, `#${id} tem ${entry.frames} quadro e não é animado`);
  }
});

test('sprite sources are declared, never mixed inside a single grid', () => {
  const sources = new Set(entries.map(([, entry]) => entry.source));
  for (const [id, entry] of entries) {
    assert.ok(entry.source, `#${id} sem fonte declarada`);
    assert.match(entry.source, /^(tppc-xy|pokeapi-gen5)$/);
  }
  // O TPPC para no #905; acima disso a fonte é o animated do Black/White.
  for (const [id, entry] of entries) {
    if (Number(id) > 905) assert.equal(entry.source, 'pokeapi-gen5');
  }
  assert.ok(sources.size >= 1);
});

test('frame boxes are measured so the 96x96 canvas can be generated', () => {
  for (const [id, entry] of entries) {
    assert.ok(entry.width > 0 && entry.height > 0, `#${id} sem dimensão`);
    const box = fitToCanvas(entry);
    assert.ok(box, `#${id} não cabe no enquadramento`);
    assert.equal(box.canvas, CANVAS);
    assert.ok(box.width <= CANVAS && box.height <= CANVAS, `#${id} estoura o canvas`);
    // Encaixa em pelo menos um dos eixos e fica ancorado embaixo.
    assert.ok(
      box.width === CANVAS || box.height === CANVAS,
      `#${id} não foi ampliado até o limite`,
    );
    assert.equal(box.offsetY + box.height, CANVAS, `#${id} sem âncora inferior`);
  }
});

test('todos os sprites da Pokédex priorizam PokeStats, com reserva estática e local', async () => {
  const { pokemonSprite, spriteCandidates, advanceSprite } =
    await import('../src/pokemonSprites.js');
  for (const p of pokemon) {
    assert.equal(
      pokemonSprite(p.id),
      `https://assets.pokestats.gg/pokeapi/v1/anim/pokemon/versions/generation-ix/scarlet-violet/${p.id}.webp`,
    );
    assert.equal(
      pokemonSprite(p.id, true),
      `https://assets.pokestats.gg/pokeapi/v1/pokemon/versions/generation-ix/scarlet-violet/${p.id}.webp`,
    );
  }
  const candidates = spriteCandidates(25, { local: true });
  let src = candidates[0];
  const image = {
    getAttribute: () => src,
    set src(value) {
      src = value;
    },
  };
  for (const next of candidates.slice(1)) {
    assert.equal(advanceSprite({ currentTarget: image }, candidates), true);
    assert.equal(src, next);
  }
  assert.equal(src, '/sprites/25.png');
  assert.equal(advanceSprite({ currentTarget: image }, candidates), false);
  assert.ok(spriteCandidates(1025, { still: true }).every((url) => !url.includes('/anim/')));
});

test('reservas dos jogos seguem a ordem solicitada sem mudar forma, gênero ou Shiny', async () => {
  const { hasFemaleSprite, spriteCandidates } = await import('../src/pokemonSprites.js');
  assert.equal(hasFemaleSprite(25), true);
  assert.equal(hasFemaleSprite(3), true);
  assert.equal(hasFemaleSprite(92), false);
  const paths = [
    'generation-ix/scarlet-violet',
    'generation-ix/legends-za',
    'generation-ix/champions',
    'generation-viii/brilliant-diamond-shining-pearl',
    'generation-viii/sword-shield',
  ];
  const prefix = 'https://assets.pokestats.gg/pokeapi/v1/';
  const animated = spriteCandidates(25, { shiny: true, female: true });
  assert.deepEqual(
    animated.slice(0, 10),
    paths.flatMap((path) => [
      `${prefix}anim/pokemon/versions/${path}/shiny/female/25.webp`,
      `${prefix}pokemon/versions/${path}/shiny/female/25.webp`,
    ]),
  );
  assert.deepEqual(
    spriteCandidates(25, { shiny: true, female: true, still: true }).slice(0, 5),
    paths.map((path) => `${prefix}pokemon/versions/${path}/shiny/female/25.webp`),
  );
  assert.ok(animated.every((url) => url.includes('/shiny/female/25.')));
  const mega = spriteCandidates(10034, { game: 'legends-za', shiny: true });
  assert.deepEqual(
    mega.slice(0, 8),
    paths
      .slice(1)
      .flatMap((path) => [
        `${prefix}anim/pokemon/versions/${path}/shiny/10034.webp`,
        `${prefix}pokemon/versions/${path}/shiny/10034.webp`,
      ]),
  );
  assert.ok(mega.every((url) => url.includes('/shiny/10034.')));
});

test('as ferramentas só apontam para arquivos locais existentes e falham com uma imagem reserva', async () => {
  const { localSprite, spriteCandidates, useSpriteFallback } =
    await import('../src/pokemonSprites.js');
  for (const p of pokemon) {
    const local = existsSync(`public/sprites/${p.id}.png`);
    assert.equal(localSprite(p.id), local ? `/sprites/${p.id}.png` : null);
    assert.equal(
      spriteCandidates(p.id, { still: true, local: true }).some((src) =>
        src.startsWith('/sprites/'),
      ),
      local,
    );
  }
  let src = spriteCandidates(1025, { still: true }).at(-1);
  const image = {
    getAttribute: () => src,
    set src(value) {
      src = value;
    },
  };
  assert.equal(useSpriteFallback({ currentTarget: image }, 1025, true), false);
  assert.equal(src, '/favicon.svg');
});

test('sprites do cartão (canvas) usam só fontes com CORS, incluindo Grovyle', async () => {
  const { canvasSpriteCandidates } = await import('../src/pokemonSprites.js');
  // Grovyle (253) não tem PNG local: a fonte é o repositório PokeAPI (CORS *),
  // nunca o CDN principal, que o navegador recusa em canvas com crossOrigin.
  assert.deepEqual(canvasSpriteCandidates(253), [
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/253.png',
  ]);
  assert.ok(canvasSpriteCandidates(253).every((url) => !url.includes('pokestats')));
  // Com PNG local, ele vem primeiro; shiny usa a pasta shiny do repositório.
  assert.equal(canvasSpriteCandidates(25)[0], '/sprites/25.png');
  assert.deepEqual(canvasSpriteCandidates(253, { shiny: true }), [
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/253.png',
  ]);
});
