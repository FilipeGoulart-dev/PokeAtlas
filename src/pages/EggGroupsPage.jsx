import { useMemo, useState } from 'react';
import { Ban, Dna, Egg, Heart, Sparkles } from 'lucide-react';
import { pokemonSprite, useSpriteFallback } from '../pokemonSprites.js';
import {
  EGG_GROUP_CATALOGUE,
  EGG_GROUP_INFO,
  EGG_GROUPS_VERSION,
  eggGroupInfo,
  speciesInGroup,
} from '../eggGroups.js';
import './EggGroupsPage.css';

// Grupos de ovo: referência exibida na mesma página do Planejador de ovos
// (#breeding/ovos; a rota antiga #breeding/grupos leva para esta seção).
// São os 15 Egg Groups das 964 espécies do PUE 1.0.11, do arquivo
// data/pue_creche.json que a própria Creche do jogo consulta
// (arena_advanced/creche.gd). Os grupos são idênticos aos oficiais (o jogo
// os baixou da PokeAPI). As regras abaixo são as do jogo — nada de ciclos
// de ovo por espécie nem de egg moves dos jogos oficiais, que o PUE não
// usa (todo ovo choca em 1.280 passos; o golpe herdado vem dos pais).
// A consulta de uma espécie (grupos, bloqueio e compatibilidade) é feita
// nos seletores do Planejador, logo acima desta referência.

const RULES = [
  {
    Icon: Heart,
    titulo: 'Casal com grupo em comum',
    texto:
      'O ovo só sai de um macho e uma fêmea que compartilhem ao menos um grupo de ovo. Sem grupo em comum, não há ovo.',
  },
  {
    Icon: Sparkles,
    titulo: 'Ditto, o curinga',
    texto:
      'Ditto cruza com qualquer Pokémon que possa gerar ovo — menos com outro Ditto. Com Ditto, o filhote é da família do outro Pokémon.',
  },
  {
    Icon: Ban,
    titulo: 'Quem não gera ovo',
    texto:
      'Lendários e míticos, bebês e espécies do grupo Não põe ovos não geram ovo na Creche — nem com Ditto.',
  },
  {
    Icon: Egg,
    titulo: 'Filhote, prazos e eclosão',
    texto:
      'O filhote é a forma base da mãe (exceção: Nidoran♀/♂ e Volbeat/Illumise podem gerar qualquer um dos dois). Casal da mesma espécie: ovo em 0,5 a 1 dia de jogo; espécies diferentes ou Ditto: 0,75 a 1,25 dia. A fila guarda até cinco ovos; para quando cheia. Eclosão em 1.280 passos e nível 5 são referências históricas.',
  },
  {
    Icon: Dna,
    titulo: 'Herança do casal',
    texto:
      'Cada IV do filhote é sorteado entre os dois pais. Com o talento Natureza Herdada, vale a natureza da fêmea ou do parceiro de Ditto; Everstone tem prioridade. A Habilidade Oculta dessa origem tem 60% de chance de passar quando existe no filhote; o talento Golpe de Herança passa o primeiro golpe conhecido elegível.',
  },
];

export function EggGroupsReference({ onPokemon }) {
  const [grupo, setGrupo] = useState('monster');

  const groupSpecies = useMemo(() => speciesInGroup(grupo), [grupo]);
  const groupInfo = eggGroupInfo(grupo);
  const breedable = useMemo(() => EGG_GROUP_CATALOGUE.filter((entry) => entry.canBreed).length, []);

  return (
    <section
      className="egg-groups-reference"
      id="grupos-de-ovo"
      aria-labelledby="egg-groups-reference-title"
    >
      <h2 id="egg-groups-reference-title">Grupos de ovo</h2>
      <p className="egg-groups-intro">
        Toda espécie do jogo pertence a um ou dois dos <strong>15 Egg Groups</strong> — é esse grupo
        que decide quem cruza com quem na Creche. Abaixo estão as espécies de cada grupo; para ver
        os grupos de uma espécie e testar um casal, use o Planejador de ovos logo acima.
      </p>
      <p className="egg-groups-note">
        Egg Groups — dados originais PUE {EGG_GROUPS_VERSION}, revalidados em 1.4.0c (pue_creche.json).
      </p>

      <h3 className="egg-groups-h3">Como a Creche decide quem cruza</h3>
      <div className="egg-groups-rules">
        {RULES.map(({ Icon, titulo, texto }) => (
          <article key={titulo} className="egg-groups-rule">
            <h4>
              <Icon size={16} /> {titulo}
            </h4>
            <p>{texto}</p>
          </article>
        ))}
      </div>

      <h3 className="egg-groups-h3">Os 15 grupos</h3>
      <div className="egg-groups-grid" role="group" aria-label="Os 15 grupos de ovo">
        {EGG_GROUP_INFO.map((info) => {
          const count = speciesInGroup(info.id).length;
          return (
            <button
              key={info.id}
              type="button"
              className={`egg-groups-card${grupo === info.id ? ' is-active' : ''}`}
              aria-pressed={grupo === info.id}
              onClick={() => setGrupo(info.id)}
            >
              <span className="egg-groups-card-name">
                <span
                  className="egg-groups-dot"
                  style={{ background: info.cor }}
                  aria-hidden="true"
                />
                {info.pt}
              </span>
              <span className="egg-groups-card-en">{info.en}</span>
              <span className="egg-groups-card-count">
                {count} {count === 1 ? 'espécie' : 'espécies'}
              </span>
            </button>
          );
        })}
      </div>
      {groupInfo && (
        <>
          <p className="egg-groups-count" role="status">
            Mostrando {groupSpecies.length} {groupSpecies.length === 1 ? 'espécie' : 'espécies'} do
            grupo {groupInfo.pt} ({groupInfo.en})
          </p>
          <div className="egg-groups-species">
            {groupSpecies.map((entry) => (
              <button
                key={entry.id}
                type="button"
                className="egg-groups-species-card"
                onClick={() => onPokemon?.(entry.id)}
                aria-label={`Abrir ficha de ${entry.name} na Pokédex`}
              >
                <img
                  src={pokemonSprite(entry.id, true)}
                  onError={(event) => useSpriteFallback(event, entry.id, true)}
                  alt=""
                  loading="lazy"
                  width="52"
                  height="52"
                />
                <span className="egg-groups-species-name">{entry.name}</span>
                <span className="egg-groups-species-dex">
                  Nº {String(entry.id).padStart(4, '0')}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      <p className="egg-groups-note">
        Contagem do jogo: {breedable} das {EGG_GROUP_CATALOGUE.length} espécies podem gerar ovo; as
        demais esbarram em algum bloqueio (lendário ou mítico, bebê ou grupo Não põe ovos — os
        bloqueios se sobrepõem). Grupos e bloqueios conferidos no arquivo pue_creche.json do PUE{' '}
        {EGG_GROUPS_VERSION}, o mesmo que a Creche consulta.
      </p>
    </section>
  );
}

export default EggGroupsReference;
