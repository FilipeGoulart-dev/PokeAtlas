# Atualização do app publicado (service worker)

O PokéAtlas é um PWA: depois da primeira visita, o navegador guarda o app
inteiro num **precache** do Workbox e passa a servi-lo do cache. Isso é ótimo
para uso offline, mas cria um risco: se o service worker (SW) novo não assume o
controle, o navegador continua servindo o `index.html` e os chunks **antigos** —
mesmo com o deploy novo no ar. O sintoma é exatamente "publiquei e o site não
carregou as mudanças".

## O que estava errado

`vite.config.js` registrava o SW manualmente (`src/main.jsx` importa
`virtual:pwa-register`) e **não declarava** `skipWaiting` nem `clientsClaim`.

O `vite-plugin-pwa` só liga essas duas opções sozinho quando `injectRegister`
é `'auto'`/`null` — não é o caso aqui. Sem elas:

1. O SW novo instalava e entrava no estado **waiting**.
2. Ele só assumiria quando **todas** as abas antigas do site fossem fechadas.
3. Enquanto isso, o SW antigo continuava servindo `index.html` do precache,
   apontando para os chunks antigos.
4. Como o app nunca recarregava, o ciclo não se resolvia — a aba ficava presa
   na versão antiga indefinidamente.

Verificação no artefato publicado (`sw.js` da branch `gh-pages`): o arquivo
tinha apenas o handler `SKIP_WAITING` (usado no modo `prompt`) e nenhuma
chamada a `clientsClaim()`. Confirmado o estado de "waiting".

## A correção

Em `vite.config.js`, dentro de `workbox`:

```js
skipWaiting: true,
clientsClaim: true,
```

Com `registerType: 'autoUpdate'` (já configurado), o fluxo passa a ser:

1. O navegador busca `sw.js` a cada navegação (e o app também chama
   `registration.update()` de hora em hora, em `src/main.jsx`).
2. O SW novo instala, chama `self.skipWaiting()` e ativa na hora.
3. `clientsClaim()` faz o SW novo assumir as abas já abertas.
4. `cleanupOutdatedCaches()` (padrão do `generateSW`) apaga o precache antigo.
5. O evento `activated` com `isUpdate` chama o `onNeedReload` do registro
   (`src/main.jsx`), que mostra um cartão discreto **“Nova versão do
   PokéAtlas disponível”** com botão **Recarregar** (`PwaPrompts.jsx`) — sem
   recarregar a página no meio da leitura. Quem deixar para depois já abre
   na versão nova na próxima visita, porque o SW novo já está no controle;
   se uma página sob demanda pedir um chunk da versão anterior, o
   `vite:preloadError` recarrega uma vez para a versão nova.

### Carimbo de versão

`vite.config.js` define `__BUILD_STAMP__` (data/hora UTC do build) e o rodapé
mostra `build AAAA-MM-DD HH:MM UTC`. Serve para conferir num relance se a aba
está na versão nova ou presa no cache antigo.

## Regressão coberta por teste

`tests/pwa-update.test.js` falha se `skipWaiting`/`clientsClaim` sumirem da
configuração, se o registro deixar de ser imediato, se a checagem periódica de
versão for removida ou se o `sw.js` gerado não contiver os dois flags.

## Escape manual (caso uma aba fique presa antes desta correção)

O SW antigo serve o app antigo, então nenhum botão dentro do app resolve.
Uma vez só, no navegador:

1. Recarregue com cache ignorado: `Ctrl+Shift+R` (Windows/Linux) ou
   `Cmd+Shift+R` (macOS). Em muitos casos já basta.
2. Se persistir: DevTools → **Application** → **Service Workers** →
   _Update on reload_ e _Bypass for network_; ou **Storage** →
   _Clear site data_.
3. No celular/PWA instalado: fechar o app por completo e abrir de novo; se
   necessário, limpar os dados do site nas configurações do navegador.

Depois desta correção o app se atualiza sozinho, sem passo manual.

## Modo offline (o que fica em cache)

- **Precache** (primeira visita): app, datasets da wiki (dentro dos chunks),
  sprites locais, itens, fontes, ícones, mapa de Kanto, mapa-múndi, artes da
  creche/guia e retratos clássicos de treinadores.
- **Cache sob demanda**: retratos de adversários, GIFs/artes grandes e
  **sprites externos já vistos** (CDN PokeStats e repositório PokeAPI, até
  800 imagens por 30 dias). Sprite externo nunca visto continua precisando
  de conexão; a interface cai para o sprite local/placeholder.
- **Instalação**: manifest preso ao escopo `/PokeAtlas/` (o app instalado
  sempre abre a produção, nunca um preview) com atalhos para Pokédex, Mapa
  e Meu treinador. O convite de instalação é um cartão discreto que só
  aparece quando o navegador oferece o prompt; dispensar segura por 30 dias.
- **Previews de PR** não registram service worker próprio e a navegação
  deles está fora do fallback do SW de produção
  (`navigateFallbackDenylist`), então preview nunca é servido com cache da
  produção.
