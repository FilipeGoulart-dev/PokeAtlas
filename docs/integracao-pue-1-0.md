# Integração com Project Ultimate Evolved 1.0.0

A versão foi conferida em `project.godot`. No PokéAtlas, a fonte segue identificada como PUE 1.0.0.

| Área | Atualização |
| --- | --- |
| Jornada | 19 etapas, da abertura em Pallet ao epílogo em New Bark Town. Inclui os nove iniciais, o Ginásio de Blue, a inscrição na Liga, as eliminatórias, as quatro provas, Lance, a página de Red e a travessia com Dário. |
| Capturas e mapa | 1.408 registros de encontro em 189 tabelas, com 267 espécies. O mapa interativo do PokéAtlas passa a abrir áreas da Rota 26, de New Bark Town e da Caverna de Cerulean. O Guia e a Pokédex também identificam os encontros fixos das três aves depois dos resgates na Silph. |
| Pokédex | Tipos, atributos, evoluções, habilidades e golpes do jogo cobrindo espécies cadastradas na extração. A referência nacional cobre as espécies restantes. A presença no cadastro de espécies não confirma uma captura. |
| Adversários | Equipes dos ginásios, variantes do rival, personagens de Celadon e Cinnabar e os 31 inscritos da Liga da História PUE. As provas e Lance usam suas equipes próprias. Os sete treinadores de New Bark e da Rota 26 ajustam a equipe ao nível informado no card. |
| Atividades opcionais | Os 32 pedidos cadastrados, com NPC, local, objetivo e recompensa, além da lista de montarias, acesso ao mergulho e limite de refeições no piquenique. |
| Imagens | Retratos de confronto e folhas de sprites extraídos da versão 1.0, incluindo Blue, Erika, Janine, Nádia, Sabrina, Kai, os examinadores, Lance e Dário. A página de Red aparece na etapa correspondente. |
| Golpes e itens | 607 golpes e 228 itens. As descrições afetadas e os itens novos receberam texto em português. As lojas são exibidas a partir de `data/shops.json`. |
| Simuladores | Cadastros e habilidades da 1.0. O combate inclui regras como Sonic Boom fixo, Freeze-Dry, Flying Press, Thousand Arrows, Thunder na chuva e modificadores de habilidades. Os parâmetros da Creche permanecem iguais aos da extração anterior. |

Os tempos e probabilidades do simulador descrevem o cenário configurado. As escolhas da IA, a posição real na arena, os efeitos em sequência e as condições de captura de eventos dependem da partida.

```sh
node scripts/sync-pue-demo.mjs "<pasta extraída>" AAAA-MM-DD
node scripts/sync-pue-release-details.mjs "<pasta extraída>"
node scripts/validate-locations.js
node scripts/validate-guides.js
```
