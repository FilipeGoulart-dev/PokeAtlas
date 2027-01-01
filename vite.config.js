import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
// Base do build: '/PokeAtlas/' em produção (padrão) e
// '/PokeAtlas/preview/pr-<N>/' nos previews de PR, via VITE_BASE_PATH.
// GitHub Pages serves the project from /PokeAtlas/; development stays at "/".
const base = process.env.VITE_BASE_PATH || '/PokeAtlas/';
// Build de preview: qualquer base diferente da de produção.
const isPreviewBuild = base !== '/PokeAtlas/';

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? base : '/',
  plugins: [
    react(),
    // PWA: instalável e funciona offline depois da primeira visita.
    // Desativado nos builds de preview: o service worker registrado no
    // escopo de produção poderia servir o preview com cache velho e
    // atrapalhar o teste da PR (opção `disable` do vite-plugin-pwa).
    VitePWA({
      disable: isPreviewBuild,
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        // id/start_url/scope explícitos no escopo de produção: o app
        // instalado sempre abre a produção, nunca um preview de PR.
        id: '/PokeAtlas/',
        name: 'PokéAtlas · Project Ultimate Evolved',
        short_name: 'PokéAtlas',
        description:
          'Pokédex, mapa de encontros, Guia da Jornada e simuladores de Project Ultimate Evolved.',
        lang: 'pt-BR',
        theme_color: '#dde5ec',
        background_color: '#dde5ec',
        display: 'standalone',
        categories: ['games', 'entertainment', 'education'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: 'icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Pokédex',
            short_name: 'Pokédex',
            url: '/PokeAtlas/#pokedex',
            icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Mapa de encontros',
            short_name: 'Mapa',
            url: '/PokeAtlas/#map',
            icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Meu treinador',
            short_name: 'Treinador',
            url: '/PokeAtlas/#trainer',
            icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
      },
      workbox: {
        // Atualização obrigatória do app.
        //
        // Sem estas duas opções o service worker novo entra em "waiting" e só
        // assume quando todas as abas antigas forem fechadas — na prática o
        // navegador continuava servindo o index.html e os chunks antigos do
        // precache, e o site publicado parecia "não carregar" as mudanças.
        //
        // O VitePWA só liga isso sozinho quando `injectRegister` é 'auto'/null;
        // aqui o registro é manual (virtual:pwa-register), então declaramos
        // explicitamente. Com skipWaiting + clientsClaim o SW novo ativa na
        // hora, o `cleanupOutdatedCaches()` abaixo apaga o precache antigo e o
        // registro avisa "nova versão disponível" com botão de recarregar,
        // sem interromper a leitura (ver src/main.jsx e PwaPrompts.jsx).
        skipWaiting: true,
        clientsClaim: true,
        // App, sprites, ícones de itens, fontes e mapa ficam disponíveis offline.
        globPatterns: [
          '**/*.{js,css,html,svg,woff2,ttf}',
          'sprites/*.png',
          'items/*.png',
          'trainers/*.png',
          'trainers/pue/versus/blue.png',
          'trainers/pue/versus/oak.png',
          'icons/*.png',
          'art/kanto-map.webp',
          'maps/*.jpg',
          'guide/*.png',
          'daycare/*.png',
        ],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: 'index.html',
        // O SW da produção também controla URLs abaixo de /PokeAtlas/. Os
        // previews têm HTML próprio e não podem receber o index da produção.
        navigateFallbackDenylist: [/^\/PokeAtlas\/preview(?:\/|$|\?)/, /^\/PokeAtlas\/community-callback\.html(?:$|\?)/],
        globIgnores: ['**/community-callback.html'],
        importScripts: ['community-sw-capability.js'],

        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              (url.origin === self.location.origin && url.pathname === '/PokeAtlas/community-callback.html') ||
              (url.origin === 'https://pokeatlas-community.vercel.app' && /^\/api\/community\/v1\//.test(url.pathname)),
            handler: 'NetworkOnly',
          },
          {
            // Mapas do atlas já visitados, sem baixar o lote completo na instalação.
            // A arte pode mudar na mesma URL; quando online, atualiza em segundo plano.
            urlPattern: ({ url }) =>
              url.origin === self.location.origin &&
              /^\/PokeAtlas\/maps\/hibrido\/[^/]+\.webp$/i.test(url.pathname),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'pokeatlas-atlas-webp-v1',
              expiration: { maxEntries: 32, maxAgeSeconds: 30 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            // Retratos de treinadores/adversários da produção: cache sob
            // demanda (são dezenas de MB no total, não cabem no precache).
            urlPattern: ({ url }) =>
              url.origin === self.location.origin && /^\/PokeAtlas\/trainers\//.test(url.pathname),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'pokeatlas-character-portraits',
              expiration: { maxEntries: 160 },
            },
          },
          {
            // GIFs animados e artes grandes da produção: cache sob demanda.
            // A mesma URL relativa pode mudar entre builds de uma PR.
            urlPattern: ({ url }) =>
              url.origin === self.location.origin &&
              /^\/PokeAtlas\/(?:pokemon|art)\//.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'pokeatlas-artwork',
              expiration: { maxEntries: 220 },
            },
          },
          {
            // Sprites externos (CDN PokeStats e repositório PokeAPI): cache
            // oportunista do que a pessoa já viu, para a Pokédex continuar
            // com imagem offline. Respostas opacas (status 0) entram porque
            // o CDN não envia CORS; sprite nunca visto continua precisando
            // de conexão — a interface já cai para o sprite local/placeholder.
            urlPattern: ({ url }) =>
              url.origin === 'https://assets.pokestats.gg' ||
              (url.origin === 'https://raw.githubusercontent.com' &&
                url.pathname.startsWith('/PokeAPI/sprites/')),
            handler: 'CacheFirst',
            options: {
              cacheName: 'pokeatlas-sprites-externos',
              expiration: {
                maxEntries: 800,
                maxAgeSeconds: 30 * 24 * 60 * 60,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  server: { host: '0.0.0.0', allowedHosts: ['.e2b.app'] },
  // Carimbo do build: aparece no rodapé e no "Sobre" para conferir, num
  // relance, se o navegador está servindo a versão nova ou o cache antigo.
  define: {
    __BUILD_STAMP__: JSON.stringify(
      `${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`,
    ),
  },
  preview: { host: '0.0.0.0', allowedHosts: ['.e2b.app'] },
  build: {
    rollupOptions: {
      input: { main: 'index.html', communityCallback: 'community-callback.html' },
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/')) return 'vendor';
          if (/\/src\/data\/(pokemon\.json|guide\.js|kanto-map\.js)$/.test(id))
            return 'pokedex-data';
        },
      },
    },
  },
}));
