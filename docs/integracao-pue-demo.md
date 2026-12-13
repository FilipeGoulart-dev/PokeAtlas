# Integração com o PUE Demo 0.2.0c

A comparação foi feita com a extração local identificada em `project.godot`. O escopo jogável foi conferido em `arena_advanced/demo.json` e `arena_advanced/demo.gd`. Os capítulos posteriores disponíveis no código ficam identificados como continuação.

| Área | Resultado no PokéAtlas | Próximo passo para cobrir melhor o jogo |
| --- | --- | --- |
| História | O Guia identifica o encerramento da demo em Vermilion e explica o Articuno bônus e o empréstimo de montarias. As etapas da Silph Co. continuam como roteiro da história encontrada nos scripts. | Conferir gatilhos de missões, presentes e escolhas opcionais à medida que novas versões jogáveis forem liberadas. |
| Líderes, rival e adversários | As equipes padrão e da História PUE conferidas em `data/trainers.json` coincidem com o site. A Liga continua com 14 possíveis adversários nas fases anteriores à final e Blue ou Leroy na final. | Registrar NPCs fora das abas atuais quando for possível ligar seus IDs de treinador à cena e à versão, incluindo os adversários e chefes escaláveis das Profundezas. |
| Capturas | O mapa e a Pokédex compartilham 749 registros de 89 tabelas, com 220 espécies. Os registros incluem método, clima quando indicado, horário e as condições de escalonamento de mergulho. | Cadastrar encontros estáticos, recompensas, trocas, fósseis e presentes como métodos próprios. O encontro bônus de Articuno está descrito na ficha. |
| Golpes e itens | Os 607 golpes foram atualizados, com mudanças em 191 registros. O catálogo tem 224 itens, incluindo as Poké Bolas da tabela separada e oito itens de história. | Cruzar `data/shops.json`, os scripts de recompensa e o catálogo para informar onde obter itens. |
| Atributos e habilidades | A ficha usa as habilidades cadastradas no PUE quando há correspondência por espécie, com 58 efeitos em português provenientes de `data/pue_habilidades.json`. Os atributos e as linhas evolutivas exibidos como referência mantêm suas fontes atuais. | Importar atributos, evoluções e golpes por nível de `data/species.json` como uma fonte PUE com versão. Verificar espécies, formas e condições que só aparecem em scripts, antes de indicar como capturáveis. |
| Combate e PokeCriação | Os catálogos informam parâmetros do PUE e as ferramentas ainda usam fórmulas de referência para as simulações. | Comparar o simulador de dano com a lógica do PUE para mira, fadiga, recarga e tempo real. Na PokeCriação, incorporar nível do criador e herança de IVs de `data/breeder_level.json` e confrontar os resultados com casos do jogo. |
| Imagens | Os 29 retratos de confronto já usados no app foram comparados com os PNGs correspondentes da extração e não mudaram. | Relacionar por ID os retratos ausentes quando a extração os trouxer, os sprites dos NPCs adicionais e as artes de itens. As imagens de referência das outras espécies podem ter estilo diferente do PUE. |

Para atualizar os dados estruturados a partir de outra extração da demo, execute na raiz do PokéAtlas:

```sh
node scripts/sync-pue-demo.mjs "<pasta do jogo extraído>" AAAA-MM-DD
node scripts/validate-locations.js
```

Confira a versão e o limite jogável em `arena_advanced/demo.json` antes de editar o Guia. Se aparecer uma nova tabela de encontros sem nome traduzido, o importador pede que ela seja incluída no mapa de nomes. Atualize as traduções de golpes e itens junto com os catálogos quando os efeitos ou IDs mudarem.
