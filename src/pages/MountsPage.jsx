import { useMemo, useState } from 'react';
import { Compass, Footprints, Gauge, Search, Trophy, Waves, Wind } from 'lucide-react';
import { pokemonSprite, useSpriteFallback } from '../pokemonSprites.js';
import {
  MOUNTS,
  MOUNTS_VERSION,
  TERRAINS,
  TERRAIN_LABEL,
  bestMounts,
  filterMounts,
  formatSpeed,
  unlockText,
} from '../mounts.js';
import './MountsPage.css';

// Guia de Montarias (#montarias): as 75 espécies montáveis do PUE 1.0.11.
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
  const [terreno, setTerreno] = useState('todas');
  const [busca, setBusca] = useState('');
  const [ordem, setOrdem] = useState('rapidas');
  const best = useMemo(() => bestMounts(), []);
  const list = useMemo(() => filterMounts({ terreno, busca, ordem }), [terreno, busca, ordem]);

  return (
    <section className="mounts-page">
      <header className="mounts-hero">
        <span className="mounts-kicker">
          <Compass size={15} /> EXPLORAÇÃO · PUE {MOUNTS_VERSION}
        </span>
        <h1>Guia de Montarias</h1>
        <p>
          {MOUNTS.length} Pokémon podem ser montados no Pokémon Ultimate Evolved — e montar não
          pede item nem evento especial: basta ter o Pokémon na sua equipe. O que destrava é o{' '}
          <strong>terreno</strong>: em terra é livre, entrar na água pede a{' '}
          <strong>Insígnia da Alma (Fuchsia)</strong> e voar pede a{' '}
          <strong>Insígnia do Vulcão (Cinnabar)</strong>.
        </p>
        <p className="mounts-note">
          Para saber onde capturar ou como evoluir cada espécie, abra a ficha dela na Pokédex —
          este guia cobre só a montaria: velocidade, terreno e desbloqueio.
        </p>
      </header>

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
        Mostrando {list.length} de {MOUNTS.length} montarias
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
                <strong>Como montar:</strong> tenha um {mount.name} na equipe. {unlockText(mount)}
              </p>
            </article>
          ))}
        </div>
      )}
      <p className="mounts-note">
        Velocidades e terrenos conferidos nos arquivos do jogo (PUE {MOUNTS_VERSION}). Para
        comparar: andar a pé faz 3,0 m/s e correr, 5,0 m/s.
      </p>
    </section>
  );
}
