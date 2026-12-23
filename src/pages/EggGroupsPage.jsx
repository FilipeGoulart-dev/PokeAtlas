import { useMemo, useState } from 'react';
import { ArrowRight, Ban, BookOpen, Dna, Egg, Heart, Search, Sparkles } from 'lucide-react';
import { pokemonSprite, useSpriteFallback } from '../pokemonSprites.js';
import {
  EGG_GROUP_CATALOGUE,
  EGG_GROUP_INFO,
  EGG_GROUPS_VERSION,
  compatibleGroupIds,
  eggGroupInfo,
  searchEggSpecies,
  speciesEggInfo,
  speciesInGroup,
} from '../eggGroups.js';
import './EggGroupsPage.css';

// Grupos de ovo (#breeding/grupos): os 15 Egg Groups das 964 espécies do
// PUE 1.0.11, do arquivo data/pue_creche.json que a própria Creche do jogo
// consulta (arena_advanced/creche.gd). Os grupos são idênticos aos oficiais
// (o jogo os baixou da PokeAPI). As regras abaixo são as do jogo — nada de
// ciclos de ovo por espécie nem de egg moves dos jogos oficiais, que o PUE
// não usa (todo ovo choca em 1.280 passos; o golpe herdado vem dos pais).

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
      'O filhote é a forma base da mãe (exceção: Nidoran♀/♂ e Volbeat/Illumise podem gerar qualquer um dos dois). Casal da mesma espécie: ovo em 0,5 a 1 dia de jogo; espécies diferentes ou Ditto: 0,75 a 1,25 dia. Todo ovo choca com 1.280 passos e o filhote nasce no nível 5.',
  },
  {
    Icon: Dna,
    titulo: 'Herança do casal',
    texto:
      'Cada IV do filhote é sorteado entre os dois pais. A natureza vem da mãe — e quem segura Everstone passa a própria natureza. A Habilidade Oculta da mãe tem 60% de chance de passar, e um golpe dos pais pode ser herdado pelo filhote.',
  },
];

function GroupChip({ groupId }) {
  const info = eggGroupInfo(groupId);
  if (!info) return null;
  return (
    <span className="egg-groups-chip">
      <span className="egg-groups-dot" style={{ background: info.cor }} aria-hidden="true" />
      {info.pt}
    </span>
  );
}

export default function EggGroupsPage({ onPokemon, onPlanEgg }) {
  const [busca, setBusca] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [grupo, setGrupo] = useState('monster');

  const matches = useMemo(() => (busca.trim() ? searchEggSpecies(busca) : []), [busca]);
  const detail = useMemo(() => {
    if (selectedId != null) return speciesEggInfo(selectedId);
    return matches.length === 1 ? matches[0] : null;
  }, [selectedId, matches]);
  const detailCompatible = detail ? compatibleGroupIds(detail) : [];
  const groupSpecies = useMemo(() => speciesInGroup(grupo), [grupo]);
  const groupInfo = eggGroupInfo(grupo);
  const breedable = useMemo(() => EGG_GROUP_CATALOGUE.filter((entry) => entry.canBreed).length, []);

  const pickSpecies = (id) => setSelectedId(id);
  const changeSearch = (value) => {
    setBusca(value);
    setSelectedId(null);
  };

  return (
    <section className="egg-groups-page">
      <header className="egg-groups-hero">
        <span className="egg-groups-kicker">
          <Egg size={15} /> CRIAÇÃO · PUE {EGG_GROUPS_VERSION}
        </span>
        <h2>Grupos de ovo</h2>
        <p>
          Toda espécie do jogo pertence a um ou dois dos <strong>15 Egg Groups</strong> — é esse
          grupo que decide quem cruza com quem na Creche. Aqui você confere os grupos de cada
          espécie, quem não gera ovo e com quais grupos cada um é compatível.
        </p>
        <p className="egg-groups-note">
          Egg Groups — dados do PUE {EGG_GROUPS_VERSION} (pue_creche.json), idênticos aos oficiais
          (PokeAPI).
        </p>
      </header>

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

      <h3 className="egg-groups-h3">
        <Search size={19} /> Busque uma espécie
      </h3>
      <label className="egg-groups-search">
        <Search size={15} />
        <input
          type="search"
          aria-label="Buscar espécie pelo nome ou número"
          placeholder="Nome ou número da Pokédex…"
          value={busca}
          onChange={(event) => changeSearch(event.target.value)}
        />
      </label>
      {busca.trim() && matches.length === 0 && (
        <p className="egg-groups-empty">Nenhuma espécie encontrada com essa busca.</p>
      )}
      {matches.length > 1 && (
        <div className="egg-groups-results" role="group" aria-label="Resultados da busca">
          {matches.slice(0, 12).map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={detail?.id === entry.id ? 'is-active' : ''}
              aria-pressed={detail?.id === entry.id}
              onClick={() => pickSpecies(entry.id)}
            >
              {entry.name}
            </button>
          ))}
        </div>
      )}
      {detail && (
        <article className="egg-groups-detail">
          <div className="egg-groups-detail-main">
            <img
              src={pokemonSprite(detail.id, true)}
              onError={(event) => useSpriteFallback(event, detail.id, true)}
              alt=""
              loading="lazy"
              width="84"
              height="84"
            />
            <div>
              <h4>{detail.name}</h4>
              <p className="egg-groups-detail-dex">Nº {String(detail.id).padStart(4, '0')}</p>
              <p className="egg-groups-chips">
                {detail.groups.map((groupId) => (
                  <GroupChip key={groupId} groupId={groupId} />
                ))}
              </p>
            </div>
          </div>
          {detail.canBreed ? (
            <p className="egg-groups-status is-ok">Pode gerar ovo na Creche.</p>
          ) : (
            <>
              <p className="egg-groups-status is-blocked">Não gera ovo na Creche.</p>
              <ul className="egg-groups-reasons">
                {detail.blockReasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </>
          )}
          {detail.canBreed && (
            <p className="egg-groups-compat">
              <strong>Cruza com os grupos:</strong>{' '}
              {detail.isDitto
                ? 'todos os grupos de quem pode gerar ovo (Ditto é o curinga).'
                : detailCompatible.map((groupId) => eggGroupInfo(groupId)?.pt).join(', ') + '.'}
            </p>
          )}
          <div className="egg-groups-actions">
            <button type="button" onClick={() => onPokemon?.(detail.id)}>
              <BookOpen size={15} /> Abrir ficha na Pokédex
            </button>
            {detail.canBreed && onPlanEgg && (
              <button type="button" onClick={() => onPlanEgg(detail.id)}>
                Planejar este ovo <ArrowRight size={15} />
              </button>
            )}
          </div>
        </article>
      )}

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
