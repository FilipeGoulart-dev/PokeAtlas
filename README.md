# PokéAtlas · Wiki de Pokémon Ultimate Evolved

> **Wiki independente feita por fãs de Pokémon Ultimate Evolved, com Pokédex nacional e ferramentas para a jornada.**
>
> [Discord de Pokémon Ultimate Evolved](https://discord.gg/NAy8W3H33W)
>
> Idealizado e desenvolvido por **[Filipe Goularte de Andrade Resende (`@FilipeGoulart-dev`)](https://github.com/FilipeGoulart-dev)**.

---

## Sobre o Projeto

O **PokéAtlas** combina o guia de Kanto com ferramentas para as **1.025 espécies da Pokédex nacional**. As listas usam `src/pokedex.js`, que lê `src/data/pokemon.json`. Uma espécie de referência pode entrar na equipe, no quiz e nas simulações sem que isso confirme a presença dela em Pokémon Ultimate Evolved. Não é necessário criar uma conta.

| Módulo                        | Escopo e Destaques                                                                                                                                                                                                                                                                                                                |
| :---------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Boas-Vindas & Perfil**      | Tela inicial em 2 etapas exibida apenas no primeiro acesso: personalização do nome (até 24 caracteres) + 17 avatares clássicos de Kanto, seguida de tour explicativo das seções do guia.                                                                                                                                          |
| **Pokédex nacional**          | Gerações I–IX, incluindo uma única entrada por espécie da linha Coop (`#0443`–`#0445`). Busca por nome ou número, filtros de geração, tipo e coleção, atributos, evolução, golpes, builds, fraquezas e registros de encontros quando disponíveis.                                                                                 |
| **Mapa de encontros**         | Jogos oficiais: regiões, versões, locais e filtro pela Pokédex nacional. Kanto e Coop: mapa 3D ampliado, busca de Pokémon e destinos, progresso de captura, zoom e filtros de horário.                                                                                                                                            |
| **Guia da Jornada**           | Roteiro passo a passo da nova história em **7 etapas**, baseado em `01_historia.pdf`, de Pallet até a abertura do caminho para a Silph, com marcação de progresso.                                                                                                                                                                |
| **Líderes e Adversários**     | Equipes dos 8 líderes extraídas do jogo Godot; Liga, rival e Giovanni como referência FireRed/LeafGreen; catálogo pesquisável de 79 treinadores adversários Rocket/Galáctica do projeto.                                                                                                                                          |
| **Catálogo de Golpes**        | Referência PBA Wiki da 1ª geração e **608 golpes** registrados no combate em tempo real do projeto Godot (não equivalem ao balanceamento oficial). “Quem aprende” pesquisa na Pokédex nacional, indicando o jogo de referência de cada Pokémon.                                                                                   |
| **Catálogo de Itens**         | Referência PBA Wiki com 78 itens e catálogo de **231 itens** do projeto Godot, com categoria, preço e efeitos; o registro não informa onde obter cada item.                                                                                                                                                                       |
| **PokeCriação (`#breeding`)** | Simulador da Creche do PUE com um Pokémon, seis IVs e nível de Criador.                                                                                                                                                                                                                                                           |
| **Montador de Equipe**        | Equipe de até **6 Pokémon** salva no navegador: matriz de fraquezas/resistências, cobertura ofensiva (STAB ou golpes sugeridos), comparação com cada **Líder e Elite Four**, sugestões de parceiros e a **melhor build de cada Pokémon** (papel, natureza, EVs, atributos no Nv. 50/100, golpes sugeridos e onde treinar os EVs). |
| **Ferramentas de Batalha**    | Calculadora dos 18 tipos, comparação de atributos, velocidade e estimativa de dano pela fórmula da Geração III.                                                                                                                                                                                                                   |
| **Quem é esse Pokémon?**      | Quiz com toda a Pokédex, por geração ou só com capturados. A silhueta dá lugar a pistas textuais se não houver imagem.                                                                                                                                                                                                            |
| **Meu Treinador**             | Conquistas e progresso por tipo da Pokédex nacional, destinos completos de Kanto, Nuzlocke com encontros conhecidos e registros manuais de qualquer espécie, backup.                                                                                                                                                              |
| **Caça Shiny**                | Sugestões de nomes da Pokédex, identificação pelo número nacional ou nome livre.                                                                                                                                                                                                                                                  |

---

O destaque da Pokédex alterna a cada 8 segundos entre dez Pokémon de Kanto usando artes locais. As setas permitem navegar e pausam a rotação; o botão central pausa ou retoma. Movimento reduzido do sistema ou a preferência de sprites estáticos desativa a rotação automática.

## English Version / Versão em inglês

Use the **PT | EN** switch in the top bar. The choice is saved in the browser (`pokeatlas-lang`), routes and links stay the same, and Portuguese remains the default. The English catalogue covers the interface, tools, guide, requests, and map text. To translate new texts, add the PT→EN entry to `src/i18n-en.js` (see `src/i18n.js`).

Use o alternador **PT | EN** na barra superior. A escolha fica salva no navegador, as rotas e links não mudam e o português continua sendo o padrão.

## Como Executar Localmente

Requer **Node.js 22+** e **npm**.

```bash
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento (0.0.0.0:5173)
npm run dev
```

### Scripts Disponíveis

```bash
npm run sprites            # Baixa sprites animados do TPPC e atualiza src/data/sprite-manifest.json
npm run sprites:check      # Confere os sprites já locais sem baixar nada
npm run build              # Valida localizações/guias e gera build de produção em dist/
npm run preview            # Serve a versão compilada localmente
npm test                   # Executa os testes unitários (Node Test Runner)
npm run test:e2e           # Executa os testes E2E no navegador Chromium (Playwright)
npm run test:pages         # Testa produção offline e previews (rode npm run build antes)
npm run validate:locations # Valida src/data/game-locations.json
npm run validate:guides    # Valida golpes, itens e manifesto de imagens locais
npm run format             # Formata código e documentação com Prettier
python3 scripts/make-roadmap-card.py         # Gera docs/roadmap-v2.png a partir do roadmap
python3 scripts/make-roadmap-card.py saida.png dark   # Mesmo cartão em tema escuro
```

O cartão `docs/roadmap-v2.png` é a imagem de divulgação do roadmap v2.0 (serve para
Discord, README ou post). Ele é desenhado com ImageMagick a partir das fontes do app
(`public/fonts/`), então não depende de navegador nem de fonte externa. Ao mudar as
fases no Notion, atualize a lista `FASES` em `scripts/make-roadmap-card.py` e rode o
script de novo. `docs/roadmap-v2-dark.png` é a variante escura e
`docs/roadmap-v2-4x5.png` é o recorte 4:5 (1200×1500) para feed.

Os testes E2E utilizam o Chromium empacotado em `@sparticuz/chromium` (Linux), extraindo bibliotecas auxiliares automaticamente em `.cache/` (ignorado pelo Git) sem exigir download externo dos servidores do Playwright.

---

## Detalhes das Funcionalidades Recentes

### 1. Boas-Vindas e Tour de Primeiro Acesso (`WelcomeOnboarding.jsx`)

- Na primeira visita (`pokeatlas-onboarded` ausente no `localStorage`), o aplicativo apresenta:
  1. **Tela de Boas-Vindas e Personalização**: prévia em tempo real do passe de treinador, escolha do nome (até 24 caracteres, com suporte a acentos e validação de campo vazio) e seleção acessível entre **17 sprites clássicos** (`Red`, `Leaf`, `Rival`, `Brock`, `Misty`, `Professor Oak`, entre outros).
  2. **Tela de Explicação do Guia**: visão geral interativa dos 6 módulos principais com atalhos diretos para cada seção ou início imediato da jornada.
- Após concluída (ou pulada em **Pular introdução**), a tela não volta a interromper os acessos seguintes. É possível revê-la sob demanda em **Preferências → Rever tela de boas-vindas**.

### 2. PokeCriação — Creche do PUE (`#breeding`)

Selecione um Pokémon cadastrado no PUE, informe os seis IVs e o nível de Criador. O simulador mostra a espécie do ovo, as garantias do nível de Criador e a distribuição de IVs por atributo. As regras vêm de `scripts/daycare.gd`, `data/species.json` e `data/breeder_level.json` do jogo.

### 3. Mapa de encontros (`#map` e `#map-pba`)

O mapa 3D exibe os encontros documentados nos arquivos do PUE.

- A ilustração 3D (`public/maps/pue_world_pokeatlas_3d.jpg`) inclui os 47 pontos de `data/town_map.json` mais seis entradas confirmadas nos mapas de zona do PUE. As duas entradas da Caverna de Diglett abrem a mesma lista de encontros; a Creche usa a lista da Rota 5. As linhas mostram onde ficam as entradas e os pontos com plaquinhas deslocadas no desenho sem escala.
- Use zoom, arraste ou **Ver mapa inteiro** para explorar. Os marcadores também podem ser acessados pelo teclado (`Tab`, `Enter`, `Espaço`), e a busca e os filtros continuam disponíveis.
- Selecione uma plaquinha para abrir a prévia. **Ver lista completa** leva ao painel com encontros, filtros de área e atalhos para o guia. Pontos como Cerulean e a Rota 10 também oferecem links para seus locais vinculados. Os pesos são os valores dos slots da tabela de encontros. Áreas sem localização identificável aparecem em **Sem posição definida**.

### Líderes e enredo de Pokémon Ultimate Evolved

- A aba **Líderes de ginásio** usa as equipes, níveis e insígnias base de `data/trainers.json` do projeto Godot. Os perfis também resumem o contexto narrativo encontrado nas falas dos líderes.
- A seção **Jornada** inclui um resumo em português de eventos encontrados nos scripts e dados do jogo, incluindo Misty e o Gyarados da Rota 25, o pedido de Erika, Koga na Torre Pokémon, o selo de Sabrina na Silph Co. e o plano de Giovanni com os pássaros lendários.
- Variantes condicionais e rematches podem alterar equipes ou falas; os cartões identificam variantes conhecidas. A Liga continua identificada como referência de FireRed/LeafGreen. O guia da jornada adapta as cenas de `01_historia.pdf`: a nova história depende da flag `pue_historia`, e o PDF não detalha todas as ações nem os eventos após a abertura de Saffron. O progresso do guia antigo permanece salvo separadamente e não é transferido automaticamente para as novas etapas.

### 4. Tema Escuro, Acessibilidade e Persistência Offline

- **Modo claro e escuro** sem flash inicial de carregamento (`index.html`), com contraste validado automaticamente (`WCAG AA >= 4.5:1`) nos testes E2E.
- **Dados locais**: a navegação e os cálculos não dependem de consultas à API. Imagens externas do PokeStats podem exigir conexão.
- **Privacidade total**: capturas, favoritos, etapas do guia, tema e perfil ficam salvos apenas em `localStorage` no próprio navegador.

### 5. Montador de Equipe e Melhor Build (`#team`)

- **Melhor build por Pokémon** (aba "Melhor build" da ficha e do montador), calculada a partir dos atributos base: papel (atacante físico/especial/misto veloz, força bruta, muralha física/especial/de HP ou imitador), natureza ideal da Geração III, distribuição de **EVs (máx. 510, 252 por atributo)** com IV 31 e valores finais no **Nv. 50 e 100** pela fórmula oficial. Ex.: Charizard Tímida 252 Atq. especial / 252 Velocidade → 161 / 167 no Nv. 50.
- **Golpes sugeridos**: até quatro por aba, considerando aprendizado por nível ou máquina, STAB, cobertura e apoio. Os dados de Kanto mantêm suas fontes anteriores; nas demais espécies, a categoria e o poder vêm da PokeAPI. Nem toda espécie tem opções de dano estimável.
- **Onde treinar os EVs**: Pokémon selvagens de Kanto que rendem o atributo desejado, ordenados pelo rendimento esperado por encontro (EVs × chance registrada).
- **Análise da equipe**: fraquezas compartilhadas, tipos sem resistência, cobertura ofensiva e prontidão contra cada Líder/Elite Four, com quem responde bem e quem corre risco.
- **Aba "Golpes"**: nível, evolução ou código da máquina conforme o jogo de referência. O painel “Quem aprende” do catálogo da Wiki também consulta os aprendizes das gerações posteriores.

### 6. Mapa: O Que Falta Capturar

- Filtro **"Só o que falta capturar"** (respeitando dia/noite), contador por plaquinha e barra de progresso por destino.
- Cartão **"Próximos alvos"** na Pokédex com os Pokémon faltantes de maior chance de encontro.

### 7. PWA, Backup e Desempenho

- **Instalável e offline** (`vite-plugin-pwa`): aplicação, dados, sprites locais, itens, fontes e mapa de Kanto ficam em cache após a primeira visita; retratos, artes e sprites externos já vistos entram em cache sob demanda. Um selo “Modo offline” aparece sem conexão e um cartão discreto oferece **instalar** quando o navegador permite (dispensar segura o convite por 30 dias). Save importado e progresso já são locais e seguem funcionando offline.
- **Backup do progresso** (Meu Treinador › Personalizar treinador): exportar/importar arquivo JSON ou **código de transferência** `PKA1.` para copiar e colar entre aparelhos, com validação e confirmação antes de restaurar.
- **Atualização automática do app publicado**: o service worker usa `skipWaiting` + `clientsClaim` e assume as abas abertas na hora; em vez de recarregar no meio da leitura, um cartão discreto avisa **“Nova versão disponível”** com botão de recarregar (quem deixar para depois já abre na versão nova na próxima visita). O rodapé mostra um carimbo `build AAAA-MM-DD HH:MM UTC`, útil para confirmar qual versão o navegador carregou. Detalhes em [`docs/pwa-atualizacao.md`](docs/pwa-atualizacao.md).
- **Code splitting**: mapa, catálogos, PokeCriação, montador, ferramentas, quiz e treinador carregam sob demanda (e são pré-carregados quando o navegador fica ocioso). O mapa de fundo foi convertido para **WebP** (3,1 MB → 433 KB).
- `main.jsx` foi dividido em `src/pages/`, `src/components/` e `src/hooks/`.

### 8. Importar save do jogo — Diário automático (`#trainer/personalizar`)

- **Importação 100% local**: o `save.json` (ou `save1.json`/`save2.json`) do Pokémon Ultimate Evolved é lido pelo seletor de arquivo ou arrastado e solto, validado como o `validate_import` do jogo — JSON com `state`, `pue_build` "full", `pue_version` ≥ 1.x e `game_version` ≥ 0.4.0 — e recusado com mensagem em PT-BR quando não é save. Nenhum byte do save sai do navegador.
- **Prévia e mescla**: antes de preencher, o painel mostra treinador, insígnias, Pokédex (capturados/vistos), pedidos e equipe. Confirmar **soma** capturas e insígnias ao registro manual (as anotações do Diário são preservadas) e data os eventos pela gravação do save (`saved_at`). Reimportar substitui o resumo sem duplicar nada.
- **Só o resumo fica salvo**: um resumo com `versao_resumo`, data da importação e versão do PUE vai para o `localStorage` (`pokeatlas-save-summary`) — nunca o save inteiro. Ele entra no Backup do progresso (Personalizar treinador) e pode ser exportado/importado como arquivo (`pokeatlas-resumo-AAAA-MM-DD.json`) para transferir entre aparelhos.
- **Dados exibidos**: nome/rival/inicial, tempo de jogo, dinheiro, local atual, insígnias na ordem do PUE, pedidos concluídos (base de 38 do jogo), lugares e segredos descobertos, equipe com nível/natureza/shiny, mochila, talentos e creche. Vontade/aversão só aparece quando o próprio jogo já revelou (`vista: true`); campos ausentes ficam "a informar", nunca inventados.
- **Testes**: `tests/fixtures/save.json` (cópia sanitizada do save real de teste) confere os números do plano — 8 capturados / 56 vistos, 1 insígnia, 2/38 pedidos e equipe Grovyle 17 · Pidgeotto 16 · Primeape 15 · Gastly 8 — com `node --test` e fluxo completo no Playwright (`tests/e2e/save-import.spec.js`).

### 9. Pesca, nadadores e progresso do save (`#agua`, `#trainer/falta`, `#trainer/dica`)

- **Pesca (dados revalidados no PUE 1.4.0c)**: página **Pesca e nadadores** com busca por Pokémon/zona, faixas raso/médio/fundo, filtro pela melhor vara que o jogador tem, selo/filtro das **16 exclusivas da pesca**, guia das 3 varas (onde conseguir e requisitos) e da mecânica (lançamento, sombra, fisgada, nota, **7% de tesouro por sorteio elegível**, garrafa condicionada, peso dos raros até 2× com a corrente e 2ª rolagem shiny com corrente ≥ 20). Dataset versionado em `src/data/pue-fishing.json` (658 registros, 40 espécies, 42 zonas); a chance é sempre rotulada como **peso dentro da faixa**.
- **Nadadores (dados revalidados no PUE 1.4.0c)**: busca por Pokémon/local, filtros por tipo de água, horário com peso recalculado por período e exclusivas da água (16). Dataset em `src/data/pue-swimmers.json` com 256 registros, 52 espécies e 46 locais; o peso relativo da tabela não é chance por minuto.
- **Pokédex sincronizada**: com o resumo do save importado, a Pokédex mostra capturados/vistos e percentuais sobre a base de **964 números** do jogo (dados 1.0.3), filtros de faltantes, vistos e não capturados e exclusivas da pesca, e selos nos cards. IVs/EVs não aparecem em ficha pública.
- **O que falta (`#trainer/falta`)**: pedidos pendentes dos 38 com dados reais (`src/data/pue-progress.json`), lugares (total derivado 37) e segredos (total derivado 32; ids não descobertos = "a informar"), e próxima etapa rotulada como **sugestão derivada**.
- **Dica por localização (`#trainer/dica`)**: cruza a localização do resumo com pesca, nadadores e encontros de terra, escondendo já capturados por padrão. Cobertura de terra é **parcial** (Rota 3, Rota 4 e Cerulean) e isso fica explícito na tela; sem casamento de local, nada de proximidade inventada (único caso "logo adiante": Rota 3 → Rota 4/Cerulean, rotulado como sugestão).
- **Testes**: `tests/pue-progress.test.js` (contagens, filtros e cruzamentos com o fixture do save) e `tests/e2e/water-progress.spec.js` (fluxo completo no navegador).

### 10. Áreas pessoais do save (`#trainer/equipe`, `#trainer/shiny`, `#trainer/creche`, `#trainer/cartao`)

- **Minha equipe (`#trainer/equipe`)**: equipe real do resumo com nível, natureza, golpes, IVs/EVs, amizade e HP atual; atributos finais calculados pela wiki e habilidade cruzada pelo `ability_slot` com a ficha da espécie. Vontade/aversão só quando o jogo já revelou. O botão abre o **simulador existente** (`#tools/compare?equipe=N`, só o índice na URL — os dados vêm do resumo local) com seletor "Minha equipe (save)" para trocar de membro já preenchido.
- **Caça Shiny personalizada (`#trainer/shiny` e topo de `#shiny`)**: shinies da equipe/caixa do resumo, alvos restantes (espécies sem shiny possuído) com busca/filtros e as **16 exclusivas da pesca** com melhor ponto; regra **1/4.096**, chance do ponto rotulada como peso **dentro da faixa** (pesca, PUE 1.0.8) ou **dentro da tabela** (nadadores, PUE 1.0.3), e combinada com shiny antes de tesouro/corrente.
- **Creche e Talentos (`#trainer/creche`)**: estado da creche do resumo (leitura defensiva; campo não reconhecido = "a informar"), compatibilidade do casal pelos grupos de ovo e planejador de talentos **começando da pontuação do save** (ids do jogo mapeados para o dataset de 29 talentos, extração 1.0.3), reaproveitando as regras do planejador do Guia. Nível de treinador não é campo do save, então o orçamento é opcional/"a informar".
- **Cartão do treinador (`#trainer/cartao`)**: imagem PNG via canvas para baixar e texto formatado para copiar no Discord, gerados localmente e **sem IVs/EVs nem vontade/aversão**; nada é publicado automaticamente.
- **Testes**: `tests/save-personal.test.js` e `tests/e2e/save-personal.spec.js`.

### 11. Calculadora de odds e localizador Alfa (`#odds`, `#odds/alfa`)

- **Odds reais do PUE 1.0.9**: shiny **1/4.096**, pesca com tesouro/corrente/segunda rolagem shiny e captura pela fórmula do jogo.
- **Localizador Alfa (`#odds/alfa`)**: só o líder de uma manada/horda rola **1/25** para nascer Alfa (corpo 1,4×, aura vermelha pulsante, etiqueta ALFA, 3 IVs perfeitos e +5 a +8 níveis). A aba cruza as **10 tabelas de horda** (50 registros, 31 espécies) por espécie e horário, mostra o melhor campo, a chance por manada gerada, a acumulada e os marcos de 50/90/99%. Mecanismo e tabelas foram reverificados ao vivo nos arquivos do PUE **1.0.9** em 20/12/2026 (as tabelas mudaram desde a base 1.0.3: pesos normalizados, Cerulean sem Wingull/Oddish e Tauros do Safári de 60 para 10 de peso). Abaixo do teto de manadas do campo, uma manada nova nasce após 8–12 s; como o teto varia por campo, o ranking é por manada, não por minuto.
- **Testes**: `tests/alpha.test.js`, `tests/odds.test.js` e `tests/e2e/odds.spec.js`.

---

## Referências e Limites de Precisão

**O PokéAtlas é um projeto comunitário independente.** Os dados de referência podem divergir da versão atual de Pokémon Ultimate Evolved.

- **Localizações da Pokédex (`src/data/game-locations.json`)**: extraídas das **77 tabelas de encontro** do projeto Godot em 12/12/2026, com **219 espécies e 682 registros**. Cada registro mostra área em português, nível, peso do slot e horário; chuva e modo de encontro aparecem junto ao local. O peso bruto não é apresentado como porcentagem de chance.
- **Espécies sem registro**: aparecem sem encontro selvagem quando não constam nas tabelas do projeto. Isso não exclui obtenção por evolução, presente ou evento.
- **Golpes e Itens (`src/data/pba_golpes_pokemon.md` e `src/data/pba_itens_pokemon.md`)**: contêm a seleção estrita da 1ª geração (**155 golpes** e **78 itens**, incluindo **17 MTs** entre `TM01–TM50` cujos golpes estrearam na Geração I), validada por `src/generationOne.js` e `scripts/validate-guides.js` no `prebuild`.
- **Learnsets e rendimento de EVs (`src/data/kanto-learnsets.json`)**: gerados por `scripts/import-learnsets.py` a partir de `pret/pokefirered` (golpes por nível, compatibilidade de TM/HM e EV yield dos 151 Pokémon). As builds e golpes sugeridos são heurísticas automáticas de referência, não regras oficiais; o fangame pode ter ajustes próprios.
- **Tipos**: a tabela mantém as resistências de Aço a Fantasma e Sombrio de FR/LG e acrescenta as relações de Fada para cobrir os 18 tipos presentes na Pokédex. É uma referência combinada, não uma confirmação das regras do fangame.

---

## Estrutura do Repositório

```text
src/
  main.jsx                   Shell principal, navegação agrupada, modais, roteamento hash e PWA
  pages/                     Pokédex, Guia, Líderes, Montador de Equipe, Ferramentas, Quiz e Treinador
  components/                Ficha do Pokémon, golpes, melhor build, modais e cards compartilhados
  hooks/useSaved.js          Estado persistido em localStorage
  pokedex.js                 Catálogo nacional, índice por ID e validação da coleção
  teamBuilder.js             Fórmulas de atributos, naturezas, builds, golpes sugeridos e análise de equipe
  battleTools.js             Efetividade, perfil ofensivo e estimativa de dano da Geração III
  learnsets.js               Golpes por nível/TM, busca reversa e rendimento de EVs
  backup.js                  Exportação, importação e código de transferência do progresso
  saveImport.js              Validação do save do PUE, resumo da importação e mescla no Diário
  quiz.js · achievements.js · nuzlocke.js  Lógica do quiz, conquistas e modo Nuzlocke
  features.css               Estilos das novas seções (claro/escuro e mobile)
  WelcomeOnboarding.jsx      Boas-vindas, personalização inicial e tour do guia (1º acesso)
  onboarding.css             Estilos responsivos e temas da experiência de boas-vindas
  BreedingSimulator.jsx      Interface interativa e guia completo da PokeCriação
  breeding.js                Motor de compatibilidade, IVs/Brilhante/Natureza, traduções e BFS
  breeding.css               Estilos responsivos e temas da PokeCriação
  TrainerProfileEditor.jsx   Modal de edição de nome e seleção acessível de 17 avatares
  trainerProfile.js          Catálogo de avatares, higienização de nomes e estado de onboarding
  ReferenceCatalogues.jsx    Páginas de Golpes (155) e Itens (78) da 1ª geração
  guideCatalogue.js          Busca, ordenação, localização e manifesto de imagens dos catálogos
  parseGuideMarkdown.js      Parser e validação estrutural dos Markdowns de golpes e itens
  generationOne.js           Validação estrita de escopo da 1ª geração
  catalogues.css             Estilos dos catálogos de referência
  PokemonLocations.jsx       Aba de encontros selvagens extraídos das tabelas do projeto Godot
  locations.js               Filtros de horário e formatação dos dados de localização
  parseLocationsMarkdown.js  Parser legado da extração anterior da PBA Wiki
  WorldMap.jsx               Explorador do mapa 2D/3D, busca, filtros e painel de destino
  KantoDrawing.jsx           Mapa isométrico e renderização das 46 plaquinhas SVG em 3D
  kantoMap.js                Índice reverso de áreas, subáreas e busca em PT/EN
  TypeBadge.jsx              Componente compartilhado de insígnias de tipo
  typeChart.js               Multiplicadores de FR/LG com as relações de Fada
  lib.js                     Filtros da Pokédex, traduções de tipos e descrições
  styles.css                 Sistema visual base e responsividade mobile/desktop
  dark-theme.css             Paleta escura completa e estados de contraste
  data/
    kanto-learnsets.json     Learnsets e EV yield dos 151 Pokémon (pret/pokefirered)
    pokemon.json             1.025 espécies nacionais, tipos, atributos, habilidades e evolução
    national-learnsets.json  Golpes por nível/máquina e EVs complementares
    national-breeding.json   Grupos, ciclos e movimentos de ovo complementares
    national-breeding-pt.json Traduções de habilidades e movimentos de ovo
    kanto-breeding.json      Grupos de ovos, ciclos, gênero e egg moves dos 151 Pokémon
    game-locations.json      682 registros de encontros extraídos do projeto Godot
    pba_localizacoes_pokemon.md Arquivo histórico da extração anterior da PBA Wiki
    pba_golpes_pokemon.md    Fonte dos 155 golpes da 1ª geração
    pba_itens_pokemon.md     Fonte dos 78 itens da 1ª geração
    kanto-map.js             Coordenadas e rótulos das 46 plaquinhas do mapa de Kanto
    guide.js                 7 etapas do guia, Líderes de Ginásio e Liga Pokémon
    item-images.json         Mapeamento das 78 imagens locais de itens
    generation-one.json      Identificadores de referência da 1ª geração
public/
  art/                       Ilustração do herói e mapa isométrico de Kanto (kanto-map.webp)
  art/                       Artes locais dos 10 destaques e mapa de Kanto
  pokemon/                   154 sprites animados (GIF); manifesto em src/data/sprite-manifest.json
  sprites/                   151 sprites estáticos de FireRed/LeafGreen, 3 de HeartGold/SoulSilver e Steelix da PokeAPI
  trainers/                  17 sprites originais de treinadores e líderes de Kanto
  items/                     78 artes e sprites locais de itens e Pokébolas
  fonts/                     Fontes locais DM Sans e Outfit (OFL)
  icons/                     Ícones do PWA (192, 512, maskable e Apple)
scripts/
  import-data.py             Atualiza Kanto sem remover as outras espécies ou as evoluções
  import-national-dex.py     Monta a Pokédex nacional e liga as evoluções nos dois sentidos
  import-learnsets.py        Importador de learnsets e EV yield de pret/pokefirered
  import-national-tools.py   Importador complementar de golpes, EVs e criação (PokeAPI)
  validate-locations.js      Validador offline do Markdown de localizações
  validate-guides.js         Validador offline dos Markdowns de golpes/itens e imagens
tests/
  breeding.test.js           Testes unitários de PokeCriação, traduções PT-BR e cadeias BFS
  data.test.js               Integridade da Pokédex, filtros e tabela de tipos
  guides.test.js             Parsers, filtros e imagens de golpes e itens
  locations.test.js          Parser, horários e integridade das localizações
  map.test.js                Cobertura das 46 plaquinhas, rotas e agrupamento de áreas
  profile.test.js            Validação de perfil, avatares e persistência de boas-vindas
  teamBuilder.test.js        Fórmulas, builds, golpes sugeridos, análise de equipe e EVs
  learnsets.test.js          Learnsets, TM/HM, busca reversa e EV yield
  battleTools.test.js        Efetividade e estimativa de dano
  backup.test.js             Exportação, validação e código de transferência
  extras.test.js             Quiz, conquistas e Nuzlocke
  e2e/
    app.spec.js              Fluxos principais da Pokédex, mapa, guia, líderes e perfil
    breeding.spec.js         PokeCriação, contraste e mobile
    national.spec.js         Integração da Pokédex nacional com as ferramentas
    catalogues.spec.js       Fluxos E2E offline e mobile dos catálogos de golpes e itens
    onboarding.spec.js       Fluxo E2E de primeiro acesso (boas-vindas + explicação)
    theme.spec.js            Persistência de tema e auditoria de contraste WCAG >= 4.5
    team.spec.js             Montador, builds, ferramentas, quiz, treinador, backup, mapa e contraste
```

---

## Autoria, Créditos e Fontes

### Autor do Projeto

- **Filipe Goularte de Andrade Resende** — Idealização, arquitetura e desenvolvimento
  - GitHub: [@FilipeGoulart-dev](https://github.com/FilipeGoulart-dev)
  - Repositório: [FilipeGoulart-dev/PokeAtlas](https://github.com/FilipeGoulart-dev/PokeAtlas)

### Fontes de Dados e Referências Visuais

- **[Pokémon Ultimate Evolved](https://discord.gg/NAy8W3H33W)** — Fangame criado por **Lyran (Lyran Games)**, o jogo documentado por esta wiki. O link é o servidor oficial do projeto no Discord; o canal do criador no YouTube é [@LyranGames](https://www.youtube.com/@LyranGames). Links indicados nos arquivos do próprio jogo (`scripts/front/game_links.gd`).
- **Tabelas do projeto Godot** — Fonte das localizações atualmente exibidas na Pokédex do PokéAtlas.
- **[pret/pokefirered](https://github.com/pret/pokefirered)** — Referência de código da Geração III para atributos, tipos, habilidades, grupos de ovos, ciclos de eclosão, movimentos de ovo e sprites de treinadores.
- **[PokeStats](https://pokestats.gg/)** — fonte dos sprites exibidos na Pokédex, incluindo imagens de Pokémon Showdown e da PokeAPI.
- **[PokeAPI / sprites](https://github.com/PokeAPI/sprites)** & **[Purukitto / pokemon-data.json](https://github.com/Purukitto/pokemon-data.json)** — Sprites de referência, artes de itens e metadados básicos da 1ª geração. Os 154 GIFs que já estão no repositório vieram do `animated` do Black/White desta fonte.
- **[Google Fonts](https://github.com/google/fonts)** (`DM Sans` e `Outfit`, licença OFL) e **[Lucide Icons](https://lucide.dev/)**.

_Pokémon e todos os nomes e personagens relacionados são marcas registradas de Nintendo, Game Freak e Creatures Inc. Este é um projeto de fã independente e sem fins lucrativos, sem qualquer afiliação oficial._

### Pokédex nacional e sprites

A Pokédex inclui as 1.025 espécies nacionais. As entradas adicionais usam dados
atuais de referência da [PokeAPI](https://github.com/PokeAPI/pokeapi), não uma
lista confirmada de Pokémon disponíveis em Pokémon Ultimate Evolved. O campo `referenceOnly`
sinaliza essa distinção, mas não bloqueia nenhuma espécie nos seletores. Os
registros de captura e os favoritos usam os números nacionais, não os IDs de formas.

A Pokédex prioriza os sprites de **Scarlet/Violet**, e as formas Mega usam
**Legends: Z-A**, disponibilizados pelo [PokeStats](https://pokestats.gg/),
animados ou estáticos conforme a preferência
de movimento reduzido. Para espécies ou formas sem a imagem preferida, o app tenta, nesta ordem, **Legends: Z-A**, **Pokémon Champions**, **Brilliant Diamond/Shining Pearl** e **Sword/Shield**. Para Megas, começa em Legends: Z-A e segue a mesma ordem a partir de Champions. Cada jogo é tentado como animação e depois imagem estática (ou apenas estática com movimento reduzido), mantendo Shiny e gênero. Só depois são tentadas outras imagens do PokeStats e, quando disponível, uma reserva local. As imagens externas precisam de conexão e nem todas as
variantes estão disponíveis no jogo ou no site.

Para atualizar os dados nacionais, faça um checkout de PokeAPI/pokeapi e execute
`python3 scripts/import-national-dex.py /caminho/pokeapi/data/v2/csv`. O script
preserva os atributos de Kanto e Coop e liga as evoluções entre gerações nos dois sentidos. O filtro de formas finais do montador de equipe usa esses mesmos vínculos.

Para regenerar os complementos de criação e de golpes, use os [CSVs da PokeAPI desta revisão](https://github.com/PokeAPI/pokeapi/tree/5787c890a4d0650e4c624bf1d17e5e7286b4500c/data/v2/csv):

```bash
python3 scripts/import-national-tools.py /caminho/pokeapi/data/v2/csv
npm test
```

O importador percorre apenas os IDs da Pokédex sem dados de Kanto (874 espécies, incluindo a linha Coop). Para cada espécie, escolhe o primeiro jogo com aprendizado por nível entre Scarlet/Violet, Sword/Shield, Brilliant Diamond/Shining Pearl e Ultra Sun/Ultra Moon. As máquinas e movimentos de ovo vêm da mesma versão, sem combinar tabelas de jogos diferentes. Poder, categoria, precisão e PP são os valores de referência do CSV de golpes, não uma reconstrução do balanceamento de cada versão. As traduções complementares de criação são mantidas em `src/data/national-breeding-pt.json`.

Na Pokédex, o painel **Filtros** permite filtrar por geração. Na ficha de cada
Pokémon é possível trocar entre Normal e Shiny e selecionar o
gênero disponível. As variantes usam imagens do PokeStats; algumas podem não
estar disponíveis. Com movimento reduzido, são
utilizadas imagens estáticas. Os gêneros e diferenças visuais usam dados de
referência da PokeAPI, não uma garantia sobre a implementação no jogo.

As fichas também oferecem formas regionais, Mega e Gigantamax quando cadastradas
na PokeAPI. Essas opções não criam entradas numeradas nem alteram captura ou
favorito: são visualizações da espécie. Os atributos exibidos continuam sendo da
forma original, e a disponibilidade em Pokémon Ultimate Evolved não foi confirmada.
Quando a imagem de uma forma não está disponível, o app informa em vez de
mostrar outra forma.
Para atualizar o catálogo: `python3 scripts/import-forms.py /caminho/pokeapi/data/v2/csv`.

### Encontros oficiais e caça Shiny

O mapa de encontros usa os registros dos CSVs da [PokeAPI](https://github.com/PokeAPI/pokeapi), separados por jogo e por região. O PokeStats disponibiliza mapas de encontros até a geração IV; os registros aqui são da PokeAPI, inclusive os de Unova, Kalos, Alola e Galar, com cobertura variável. Paldea não possui dados de encontros de Scarlet/Violet na PokeAPI; a ausência de registros não indica ausência de Pokémon. Eles não são os encontros de Pokémon Ultimate Evolved. Cada linha apresenta o peso do slot, não uma chance total agregada; método, área e condições devem ser considerados. As plaquinhas de cidades estão disponíveis nos nove mapas; as posições nas ilustrações fora de Kanto são aproximadas, não coordenadas oficiais. Outros locais podem ser selecionados na lista. Para atualizar os dados, execute `python3 scripts/import-official-encounters.py /caminho/pokeapi/data/v2/csv`.

O contador de caça Shiny sugere nomes da Pokédex, aceita números nacionais e apelidos, salva os registros no navegador e calcula a chance acumulada para uma taxa constante escolhida pelo usuário. Ele não determina automaticamente taxas especiais de cada jogo. O guia de Feebas inclui instruções por jogo, diário manual e anotações salvas por jogo no navegador; os números do diário são uma sequência pessoal, não coordenadas. O cálculo de pontos ainda não foi implementado aqui e o guia direciona à calculadora externa do PokeStats.

### Dados do Pokémon Ultimate Evolved

Os catálogos de Project Ultimate Evolved 1.0.0 reúnem 228 itens e 607 golpes. O Guia da Jornada tem 19 etapas até os créditos e a página de adversários inclui os 31 inscritos da Liga da História PUE, as quatro provas e Lance. [Cobertura e instruções de importação](docs/integracao-pue-1-0.md)

A Pokédex e o mapa usam os mesmos 1.445 registros de encontros selvagens em 192 tabelas, com 267 espécies, revalidados no PUE 1.4.0c. A pesca tem 658 registros separados, em 42 zonas, com 40 espécies. As fichas exibem os tipos, atributos, evoluções e golpes cadastrados no PUE para as espécies cobertas.

Os retratos e sprites dos adversários vêm dos arquivos do PUE. Os itens usam imagens disponíveis em [PokeAPI/sprites](https://github.com/PokeAPI/sprites) e o catálogo mostra um ícone genérico quando falta arte correspondente.
