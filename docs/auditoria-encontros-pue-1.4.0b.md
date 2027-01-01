# Auditoria de encontros e eventos — PUE 1.4.0b

Conferência local, somente leitura, em 1º de janeiro de 2027. A extração de 14:13:08 e o pacote instalado possuem o mesmo `project.binary` (SHA-256 e01af24ebca5d6e8566a4e4c2608a1b5af569fdec9d07f6d6657f050aebc563b). Não houve teste real de cada encontro no jogo; o índice informa registros e possibilidades respaldados pelos arquivos, não garantias de spawn, captura ou percurso.

## Tabelas selvagens e pesca

- 192 tabelas, 1.445 registros, 267 espécies selvagens: comparação por número nacional, tabela/área, modo, horário, clima, nível, peso, comportamento, raridade e escala da equipe. 199 grupos tabela/modo/clima correspondem às 199 áreas rotuladas na wiki. Mantidos os registros e atualizada a fonte.
- 658 registros de pesca, 42 zonas, 40 espécies, 16 exclusivas: comparação por ID da zona, faixa, nível, peso, raridade e comportamento, sem divergência. Os dados de pesca foram revalidados; as fórmulas mecânicas históricas não tiveram sua versão alterada.
- 968 fichas de espécie/formas na extração, 964 identificadores nacionais distintos, todos existentes no catálogo PUE da wiki.
- A lista separada de nadadores passa a 256 registros, com Blastoise (Nv. 38–40; peso de 0,17 na tabela) no Safari Centro e Oeste. Corrigidos cinco pesos, doze campos de método histórico e os pesos relativos por período; o mapa usa seus pinos existentes. A porcentagem exibida é normalizada pela tabela correspondente, não probabilidade por minuto ou visita.

## Eventos no “Onde encontrar” (separados dos registros de captura)

- 405 referências de possível Pokémon ferido (145 espécies, 29 áreas), cruzando os mapas ativos, zonas de spawn não aquáticas, regras do script e entradas visíveis/de ambos os modos. O evento aleatório usa a tabela mais próxima, respeita horário e chuva. Não atribuídos pontos fixos nem chances. Entradas de disfarce e o fallback genérico de Rattata não são transformados em garantias adicionais; Rattata Nv. 3 no tutorial da Rota 1 é confirmado.
- 188 referências de possíveis vítimas de resgate em 21 áreas. A configuração de resgate tem 22 áreas, mas a rotina aleatória atual só habilita prefixos de rota, Monte Lua e Túnel de Pedra. O registro da Floresta de Viridian não foi apresentado como sorteio aleatório; seu resgate tutorial de Caterpie está confirmado pelo script. Participantes dos resgates são listados à parte.
- Encontros fixos vindos de `data/pue_fixos.json` e registros do mapa. Onde havia uma referência de cena compilada, foram comparados os identificadores: 38 de 39 estáticas do mapa têm UID na cena correspondente. A estática não vinculada da creche não foi adicionada. Mewtwo, Riolu, Ralts e as aves já possuíam registros especiais; não foram substituídos. O nível configurado do Zapdos em uma tabela de mapa não foi usado para sobrescrever a descrição do evento, pois o roteiro pode aplicar outro nível.
- Missões de busca e ajuda identificadas em `arena_advanced/pedidos.json` (38 pedidos revisados) e scripts de interiores/história. Missões que pedem mostrar Pokémon já presentes no time não implicam um encontro selvagem naquela cidade. Modelos/figuras e pistas sem aparição confirmada não são tratados como Pokémon encontráveis.
- A Liga e equipes de treinadores não são novas localidades selvagens. Minieventos que reutilizam as tabelas selvagens não receberam pontos de captura duplicados. Observações e recompensas identificadas pelos scripts têm sua própria categoria.

## Dratini

- Safári Centro, Nível 18–22, e Oeste, Nível 20–24, nadando (peso 1 em cada tabela). Pesca de fundo em cinco setores: Centro, Leste, Norte, Oeste e Vale do Brejo, Nível 39–43 (peso 1 por faixa).
- Observação na Lagoa de Vidro depois de restaurar a segunda queda do Rio Escondido, em `k102.gd` e `k102_ponto.gd`. O script cria um Dratini não selvagem, de Nível 18.
- Prêmio confirmado no balcão de prêmios do Game Corner de Celadon: Dratini Nv. 18 por 2.800 moedas, com `prize_mons` vinculado na cena compilada CeladonPrizeRoom. Abra, Clefairy, Scyther e Porygon também constam nessa lista.
- Não foi encontrada evidência do Dratini no Túnel de Pedra, nas tabelas de resgate nem na rotina de Pokémon ferido dessa versão. O Dratini das tabelas selvagens é nadador do Safári, fora das zonas que hospedam a rotina de ferido. Não inferir um evento não comprovado de eventual relato de outra versão.

## Evidência de código (sem copiar scripts do jogo)

Os scripts compilados do pacote instalado (GDSC, tokenizer 101) foram lidos apenas para confirmar as regras e condições acima. O `data/rescue.json` do pacote é idêntico à extração.

- `scripts/game.gdc`: SHA-256 05dd8deef0193cd2930baf9b80008c870210f011bd5ec1f31d43575e37738515; funções de evento, _hosts_event, _event_table, _spawn_wounded e resgate tutorial.
- `scripts/encounters.gdc`: 3c2352ee14101aef17ece35263c5eee012b5296afaf1d9a31b5a58e0ef0c0275; seleção de modo e elegibilidade por horário/clima.
- `scripts/wild_rescue.gdc`: 3e6798b375e9f988b26d96124d7d16d2887e5d49f84b8d9ddc4fc476a8775227; escolha da vítima e adversários.
- `scripts/wild_wounded.gdc`: 03feca88cbf9a810845dc8dc79b83c3b30bd6cfe4a7cb0b52f05c679491136cb; condições e cura.
- `data/rescue.json`: 5a3c1bc3fb41f8dcd1e0b7dd9b54cb5e3d54955140fea7c5000cf8c0848fe744.
- `data/pue_fixos.json`: cf410a8ecadb7885ca2a8f12b7d4f3b84f9c68bc71b17947d1fe72591526ea06.
- `arena_advanced/pedidos.json`: 654bf0d327d567a0759d10e2adea89b6bca01c35842d551e5324f31f7ca596be.
- `arena_advanced/k102.gd`: a35d5eeb0dda87380576f86ce35bca694f4cd36e1341ada7384725f49f925c7e.
- `arena_advanced/k102_ponto.gd`: a143bfe6a39ba0a1b65c8737d3a54f60adb4cf3590f7ce150e09635a198eebf8.

Links de eventos apontam apenas para regiões já existentes no mapa; não geram novos pinos nem alvos de captura.
