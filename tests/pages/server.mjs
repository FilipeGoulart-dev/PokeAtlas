import { preview } from 'vite';

const previewPath = '/PokeAtlas/preview/pr-999/';
let artworkVersion = 0;

const server = await preview({
  preview: { host: '0.0.0.0', port: 4174, strictPort: true },
  plugins: [
    {
      name: 'pages-preview-fixture',
      configurePreviewServer(server) {
        server.middlewares.use((request, response, next) => {
          if (request.url === previewPath) {
            response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            response.end(
              '<!doctype html><title>Preview de teste</title><h1>Preview da PR 999</h1>',
            );
            return;
          }
          if (request.url === `${previewPath}maps/hibrido/probe.webp`) {
            response.writeHead(200, { 'Cache-Control': 'no-store' });
            response.end('preview atlas probe');
            return;
          }
          if (request.url === `${previewPath}art/probe.svg`) {
            artworkVersion++;
            response.writeHead(200, {
              'Content-Type': 'image/svg+xml',
              'Cache-Control': 'no-store',
            });
            response.end(
              `<svg xmlns="http://www.w3.org/2000/svg"><text>versao-${artworkVersion}</text></svg>`,
            );
            return;
          }
          next();
        });
      },
    },
  ],
});

server.printUrls();
