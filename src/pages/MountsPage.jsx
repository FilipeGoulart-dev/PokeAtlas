import { useMemo, useState } from 'react';
import { Compass, Footprints, Gauge, Search, Trophy, Waves, Wind } from 'lucide-react';
import { pokemonSprite, useSpriteFallback } from '../pokemonSprites.js';
import {
  MOUNTS,
  MOUNTS_VERSION,
  MOUNTS_DATA_VERSION,
  TERRAINS,
  TERRAIN_LABEL,
  bestMounts,
  filterMounts,
  formatSpeed,
  unlockText,
} from '../mounts.js';
import exploration from '../data/pue-exploration.json' with { type: 'json' };
import { getStoredLang } from '../i18n.js';
import './MountsPage.css';

// Guia de Montarias (#montarias): as 81 espécies montáveis do PUE 1.3.0.
// Montar não pede item nem evento por espécie: basta ter o Pokémon na equipe
// (player.gd/mount_up e mount_rig.gd/can_ride). O desbloqueio é por terreno:
// água pede a Insígnia da Alma (Fuchsia) e voo a do Vulcão (Cinnabar).

const SITUATIONS = [
  { terreno: 'terra', titulo: 'Mais rápida em terra', Icone: Footprints },
  { terreno: 'agua', titulo: 'Mais rápida na água', Icone: Waves },
  { terreno: 'ambos', titulo: 'Terra e água numa só', Icone: Compass },
  { terreno: 'ar', titulo: 'Voo mais rápido', Icone: Wind },
];

export default function MountsPage({ onPokemon }) {
  const en = getStoredLang() === 'en';
  const [terreno, setTerreno] = useState('todas');
  const [busca, setBusca] = useState('');
  const [ordem, setOrdem] = useState('rapidas');
  const best = useMemo(() => bestMounts(), []);
  const list = useMemo(() => filterMounts({ terreno, busca, ordem }), [terreno, busca, ordem]);

  return (
    <section className="mounts-page">
      <header className="mounts-hero">
        <span className="mounts-kicker">
          <Compass size={15} /> {en ? "EXPLORATION" : "EXPLORAÇÃO"} · PUE {MOUNTS_DATA_VERSION}
        </span>
        <h1>Guia de Montarias</h1>
        <p>
          {en
            ? `${MOUNTS.length} rideable Pokémon are documented. Historically documented unlocks: land needs no badge, water requires the Soul Badge (Fuchsia), and flight requires the Volcano Badge (Cinnabar). Riding requires the Pokémon on the team. The core unlock scripts were not available for revalidation in 1.4.0c.`
            : `${MOUNTS.length} Pokémon montáveis documentados. Desbloqueios documentados anteriormente: terra sem insígnia, água com a Insígnia da Alma (Fuchsia), voo com a Insígnia do Vulcão (Cinnabar). Para montar é necessário ter o Pokémon na equipe. Os scripts centrais de desbloqueio não estavam disponíveis para revalidação em 1.4.0c.`}
        </p>
        <p className="mounts-note">
          Para saber onde capturar ou como evoluir cada espécie, abra a ficha dela na Pokédex —
          este guia cobre só a montaria: velocidade, terreno e desbloqueio.
        </p>
      </header>

      <p className="mounts-note">
        {en
          ? `Diving: ${exploration.diving.length} compatible Pokémon; requires surfing (not flying), the Marsh Badge and the Gyarados event at the cape. Three dive spots lie near Cerulean (Routes 24/25). Underwater speed is 75% of surface speed.`
          : `Mergulho: ${exploration.diving.length} Pokémon compatíveis; exige estar surfando (não voando), a Insígnia do Pântano e o evento do Gyarados do cabo. São três pontos de mergulho perto de Cerulean (Rotas 24/25). A velocidade subaquática é 75% da velocidade de superfície.`}
        {' '}<a href="#guide">{en ? 'Journey guide' : 'Guia da Jornada'}</a>
      </p>
      <h2 className="mounts-h2">
        <Trophy size={19} /> Melhor montaria para cada situação
      </h2>
      <div className="mounts-best-grid">
        {SITUATIONS.map(({ terreno: id, titulo, Icone }) => (
          <article key={id} className="mounts-best-card">
            <h3>
              <Icone size={16} /> {titulo}
            </h3>
            <p className="mounts-best-speed">{formatSpeed(best[id][0].speed)}</p>
            <p className="mounts-best-names">{best[id].map((mount) => mount.name).join(' · ')}</p>
            <p className="mounts-best-unlock">{unlockText(best[id][0])}</p>
          </article>
        ))}
      </div>

      <h2 className="mounts-h2">
        <Gauge size={19} /> Todas as montarias
      </h2>
      <div className="mounts-controls">
        <div className="mounts-filters" role="group" aria-label="Filtrar por terreno">
          <button
            type="button"
            className={terreno === 'todas' ? 'is-active' : ''}
            aria-pressed={terreno === 'todas'}
            onClick={() => setTerreno('todas')}
          >
            Todas
          </button>
          {TERRAINS.map(({ id, rotulo }) => (
            <button
              key={id}
              type="button"
              className={terreno === id ? 'is-active' : ''}
              aria-pressed={terreno === id}
              onClick={() => setTerreno(id)}
            >
              {rotulo}
            </button>
          ))}
        </div>
        <label className="mounts-search">
          <Search size={15} />
          <input
            type="search"
            aria-label="Buscar montaria pelo nome"
            placeholder="Buscar pelo nome…"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />
        </label>
        <label className="mounts-sort">
          Ordenar
          <select
            aria-label="Ordenar montarias"
            value={ordem}
            onChange={(event) => setOrdem(event.target.value)}
          >
            <option value="rapidas">Mais rápidas</option>
            <option value="lentas">Mais lentas</option>
            <option value="nome">Nome (A–Z)</option>
          </select>
        </label>
      </div>
      <p className="mounts-count" role="status">
        {en ? `Showing ${list.length} of ${MOUNTS.length} mounts` : `Mostrando ${list.length} de ${MOUNTS.length} montarias`}
      </p>
      {list.length === 0 ? (
        <p className="mounts-empty">Nenhuma montaria encontrada com esses filtros.</p>
      ) : (
        <div className="mounts-grid">
          {list.map((mount) => (
            <article key={mount.name} className="mounts-card">
              <button
                type="button"
                className="mounts-card-main"
                onClick={() => onPokemon?.(mount.id)}
                aria-label={`Abrir ficha de ${mount.name} na Pokédex`}
              >
                <img
                  src={pokemonSprite(mount.id, true)}
                  onError={(event) => useSpriteFallback(event, mount.id, true)}
                  alt=""
                  loading="lazy"
                  width="72"
                  height="72"
                />
                <span className="mounts-card-name">{mount.name}</span>
                <span className="mounts-card-dex">
                  Nº {String(mount.id).padStart(4, '0')}
                </span>
              </button>
              <p className="mounts-card-row">
                <span className={`mounts-badge is-${mount.terreno}`}>
                  {TERRAIN_LABEL[mount.terreno]}
                </span>
                <strong>{formatSpeed(mount.speed)}</strong>
              </p>
              <p className="mounts-card-obtain">
                <strong>{en ? 'How to ride:' : 'Como montar:'}</strong> {en ? `Have ${mount.name} on the team.` : `Tenha um ${mount.name} na equipe.`} {unlockText(mount)}
              </p>
            </article>
          ))}
        </div>
      )}
      <p className="mounts-note">
        {en
          ? `Mount names, surface speeds and modes from PUE ${MOUNTS_VERSION}, revalidated in ${MOUNTS_DATA_VERSION}. Walking: 3.0 m/s; running: 5.0 m/s. Flying is defined by a separate game flag; it is not a land-only mount.`
          : `Nomes, velocidades de superfície e modos da base PUE ${MOUNTS_VERSION}, revalidados em ${MOUNTS_DATA_VERSION}. A pé: 3,0 m/s; correndo: 5,0 m/s. Voo é definido por um campo separado do jogo; não é montaria somente terrestre.`}
      </p>
    </section>
  );
}
