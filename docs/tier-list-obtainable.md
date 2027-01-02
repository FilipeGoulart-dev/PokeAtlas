# Tier List — atualização com aquisição documentada

A coorte dos dois rankings contém apenas espécies base com evidência de obtenção. Nem presença em species.json, arte, NPC, encontro de observação, disfarce de Ditto, alvo de pedido, rescue opponents ou boss sem captura/recompensa demonstrada comprovam obtenção. As fichas nacionais permanecem intactas na Pokédex.

Após atualizar a extração PUE e sincronizar/verificar os datasets da wiki (encounters, pesca, nadadores, eventos, especiais, catálogo/lojas, pedidos, mineração, criação, equipe de ginásios e release), executar:

```sh
node scripts/generate-tier-obtainable.mjs "/caminho/PUE/data" "/caminho/PUE/data/league.json" /tmp/tier-ranking-review.json
```

O gerador usa species/moves/types/move_tutors da extração e as tabelas de obtenção verificadas da wiki. Ele não publica, não altera a Pokédex e não presume que o número da Geração nacional implica obtenção. Valide a saída e revise os dados do jogo se novas condições/métodos forem introduzidos. Os ratings de habilidades documentadas são mantidos da rubrica aprovada; novas habilidades não confirmadas ficam sem pontos, devendo ser revisadas antes de adquirir nota. Não reutilizar nota se o efeito da habilidade mudar. Substitua src/data/tier-ranking.json somente após revisão dos dados, teste de regressão e aprovação.

A evidência positiva inclui captura com peso/chance positiva, iniciais, premiação confirmada, viagens/chefes capturáveis e evolução de uma espécie comprovada com requisitos praticáveis (itens com fonte documentada, golpes com evidência e condições verificadas); criação usa compatibilidade verdadeira e Ditto documentado, não inverte arbitrariamente uma família. Para eventos desconhecidos e pré-requisitos novos, a regra fecha conservadoramente. Estágios são estimativas de região e níveis, não prova de desbloqueio exato. A fase da Liga usa equipes e níveis da primeira Liga em league.json; no pós-jogo usa a Liga repetível, com campeão Leroy e demais equipes documentadas. Se a etapa não é estimável, a espécie permanece na mesma coorte de obtíveis, com evidência e sem nota de Jornada. Força preserva percentis de atributos das fichas base do PUE e recalcula os cortes das notas completas na coorte obtível; compatibilidade de golpes, habilidades ocultas listadas e notas não provam obtenção de combinação legal, nem garantem vitória.
