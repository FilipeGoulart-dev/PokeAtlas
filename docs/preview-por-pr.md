# Preview clicável por PR

Cada PR aberta contra a `main` ganha um link clicável com o build daquela PR,
para testar antes do merge. A produção continua no endereço de sempre.

| Ambiente | URL |
|---|---|
| Produção | https://filipegoulart-dev.github.io/PokeAtlas/ |
| Preview da PR N | https://filipegoulart-dev.github.io/PokeAtlas/preview/pr-N/ |

## Como funciona

Tudo vive na branch **`gh-pages`**, que é a fonte do GitHub Pages:

- **Produção** — o workflow `deploy.yml` roda a cada push na `main` (ou manual)
  e publica o `dist` na **raiz** da `gh-pages`, preservando a pasta `preview/`.
- **Preview** — o workflow `preview.yml` roda em toda PR aberta contra a `main`
  (`opened`, `synchronize`, `reopened`): roda `npm ci`, `npm test` e
  `npm run build` com a base `/PokeAtlas/preview/pr-<N>/`, publica
  o `dist` em `preview/pr-<N>/` na `gh-pages` e comenta o link na PR
  (um único comentário, atualizado a cada push).
- **Limpeza** — o workflow `cleanup-preview.yml` roda quando a PR fecha
  (mergeada ou não) e remove `preview/pr-<N>/` da `gh-pages`.

Os três workflows usam só o `GITHUB_TOKEN` (nenhum token pessoal) e
compartilham o grupo de concorrência `gh-pages`: as escritas na branch são
serializadas, para um push não sobrescrever o outro.

### O build de preview

- `vite.config.js` lê a base da variável `VITE_BASE_PATH`, com padrão
  `/PokeAtlas/`. O build de produção continua idêntico ao de
  antes; o de preview só muda a base. Para testar localmente:
  `VITE_BASE_PATH=/PokeAtlas/preview/pr-999/ npm run build`.
- Nos builds de preview o service worker do VitePWA é desativado
  (`disable: true`): o preview não registra SW próprio e não é instalável/offline.
  O SW da produção continua controlando o escopo `/PokeAtlas/`, que inclui os
  previews, mas exclui `/PokeAtlas/preview/` da navegação em cache e do cache
  de artes. Assim, quem já abriu a produção recebe o HTML e as imagens da PR,
  não os arquivos de produção ou de um build anterior da mesma PR.
- `npm run build && npm run test:pages` testa em Chromium a produção offline
  e o isolamento dos previews; o workflow de produção roda o mesmo teste antes
  de publicar.

## Ativação (passo único que falta)

A PR que criou este sistema **não pode ser mergeada sem este passo
coordenado**: enquanto a fonte do Pages for "GitHub Actions", o preview
não aparece e o novo `deploy.yml` não atualiza a produção (ver o aviso no
topo do arquivo). Faça o merge e a troca na mesma sessão, nesta ordem:

1. Mergear a PR do preview.
2. Aguardar o workflow `Deploy to GitHub Pages` ficar verde na `main` e
   conferir que a branch `gh-pages` existe com o site na raiz.
3. No GitHub, abrir **Settings > Pages > Build and deployment > Source**
   e trocar para **Deploy from a branch**; em **Branch**, escolher
   **`gh-pages`** e a pasta **`/ (root)`**. Salvar.
4. Conferir a produção em
   https://filipegoulart-dev.github.io/PokeAtlas/ e abrir
   uma PR de teste para ver o link do preview aparecer no comentário.

## Limitações

- PRs de **forks** não recebem preview: o `GITHUB_TOKEN` é somente-leitura
  nesses casos. Previews funcionam para PRs de branches do próprio repo.
- Os previews são públicos, como a produção — não suba segredos neles.
- Com `keep_files: true`, arquivos com hash antigo que saíram do `dist`
  podem ficar na raiz da `gh-pages`; são inertes (nada os referencia).
  Se um dia acumular muito lixo, dá para limpar a raiz republicando
  (ou apagando a branch e deixando o `deploy.yml` recriá-la).

## Rollback

Para voltar ao deploy antigo (fonte "GitHub Actions"):

1. Em **Settings > Pages > Build and deployment > Source**, voltar para
   **GitHub Actions**.
2. Restaurar o `deploy.yml` antigo do histórico do git (ele é o que estava
   na `main` antes da PR do preview):
   `git show <commit-anterior-à-PR>:.github/workflows/deploy.yml > .github/workflows/deploy.yml`
   e commitar. O `deploy.yml` antigo usava `actions/upload-pages-artifact`
   + `actions/deploy-pages` a cada push na `main`.
3. Opcional: apagar `preview.yml`, `cleanup-preview.yml` e este documento,
   e apagar a branch `gh-pages` (só depois do passo 1, senão o site sai
   do ar até o próximo deploy).
