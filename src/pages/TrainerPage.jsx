import { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Skull,
  Lock,
  CheckCircle2,
  Info,
  Trash2,
  AlertTriangle,
  Heart,
  Archive,
  Footprints,
  Compass,
  MapPin,
  Swords,
  Sparkles,
  Sprout,
  IdCard,
  Home,
} from 'lucide-react';
import { pokemon, pokemonById as byId, validPokemonIds, dexCount } from '../pokedex.js';
import PokemonOptions from '../components/PokemonOptions.jsx';
import SectionTabs from '../components/SectionTabs.jsx';
import JourneyDiary from '../components/JourneyDiary.jsx';
import SaveImportPanel from '../components/SaveImportPanel.jsx';
import { WhatsMissing, LocationTip } from '../components/SaveProgressPanel.jsx';
import {
  MyTeam,
  ShinyPersonal,
  DaycareTalents,
  TrainerCard,
} from '../components/SavePersonalPanel.jsx';
import PokemonSprite from '../components/PokemonSprite.jsx';
import TrainerHome, { TrainerHeroCard } from '../components/TrainerHome.jsx';
import { trainerHomeModel } from '../trainerHome.js';
import { chapters } from '../data/guide';
import { typeNames, typeColors, pad } from '../lib';
import { region } from '../mapRegion.js';
import { missingByGroup } from '../kantoMap.js';
import { achievementSummary, computeAchievements, typeProgress } from '../achievements.js';
import {
  NUZLOCKE_RULES,
  NUZLOCKE_STATUS,
  duplicateSpecies,
  nuzlockeSummary,
  sanitizeNuzlocke,
  setEncounter,
} from '../nuzlocke.js';

const encounterAreas = region.groups.filter((g) => g.pokemonIds.length > 0);
const validAreas = new Set(encounterAreas.map((g) => g.id));

function Achievements({ achievements }) {
  const summary = achievementSummary(achievements);
  const homeModel = useMemo(() => trainerHomeModel(saveResumo), [saveResumo]);
  const manualHome = {
    capturados: caught.length,
    totalDex: dexCount,
    percentualCapturas: dexCount ? (caught.length / dexCount) * 100 : 0,
    indicadores: [
      {
        id: 'conquistas',
        label: 'Conquistas da wiki',
        valor: summary.unlocked,
        total: summary.total,
        percentual: summary.percent,
        detalhe: 'medalhas pelo seu progresso no PokéAtlas',
      },
      {
        id: 'etapas',
        label: 'Etapas da jornada',
        valor: progress.length,
        total: chapters.length,
        percentual: chapters.length ? (progress.length / chapters.length) * 100 : 0,
        detalhe: 'capítulos do guia marcados como concluídos',
      },
      {
        id: 'destinos',
        label: 'Destinos completos em Kanto',
        valor: completedAreas,
        total: region.groups.filter((g) => g.pokemonIds.length).length,
        percentual: (() => {
          const total = region.groups.filter((g) => g.pokemonIds.length).length;
          return total ? (completedAreas / total) * 100 : 0;
        })(),
        detalhe: 'áreas com todos os encontros capturados',
      },
    ],
  };
  return (
    <>
      <div className="readiness">
        <div>
          <strong>
            {summary.unlocked}/{summary.total}
          </strong>
          <span>conquistas desbloqueadas</span>
        </div>
        <span className="progress-track" aria-hidden="true">
          <i style={{ width: `${summary.percent}%` }} />
        </span>
      </div>
      <ul className="achievement-grid">
        {achievements.map((a) => (
          <li key={a.id} className={a.unlocked ? 'unlocked' : ''}>
            <span className="achievement-icon">
              {a.unlocked ? <Award size={20} /> : <Lock size={17} />}
            </span>
            <div>
              <strong>{a.title}</strong>
              <small>{a.description}</small>
              <span className="achievement-progress">
                <span className="progress-track" aria-hidden="true">
                  <i style={{ width: `${(a.value / a.goal) * 100}%` }} />
                </span>
                <em>
                  {a.value}/{a.goal}
                </em>
              </span>
            </div>
            {a.unlocked && <CheckCircle2 size={16} className="achievement-check" />}
          </li>
        ))}
      </ul>
    </>
  );
}

function Stats({ caught, completedAreas }) {
  const rows = typeProgress(pokemon, caught);
  const percent = (caught.length / pokemon.length).toLocaleString('pt-BR', {
    style: 'percent',
    maximumFractionDigits: 1,
  });
  return (
    <>
      <div className="trainer-stat-cards">
        <article>
          <strong>{percent}</strong>
          <span>da Pokédex nacional</span>
        </article>
        <article>
          <strong>{caught.length}</strong>
          <span>de {dexCount} capturados</span>
        </article>
        <article>
          <strong>{completedAreas}</strong>
          <span>destinos completos em Kanto</span>
        </article>
        <article>
          <strong>{rows.filter((r) => r.caught === r.total).length}</strong>
          <span>tipos completos</span>
        </article>
      </div>
      <h3 className="trainer-section-title">Progresso por tipo</h3>
      <ul className="type-progress">
        {rows.map((r) => (
          <li key={r.type}>
            <span className="type-progress-name" style={{ '--type-color': typeColors[r.type] }}>
              {typeNames[r.type]}
            </span>
            <span className="progress-track" aria-hidden="true">
              <i
                style={{ width: `${(r.caught / r.total) * 100}%`, background: typeColors[r.type] }}
              />
            </span>
            <em>
              {r.caught}/{r.total}
            </em>
          </li>
        ))}
      </ul>
    </>
  );
}

function Nuzlocke({ nuzlocke, setNuzlocke, onPokemon }) {
  // Só o seletor ativo precisa montar as opções extras da Pokédex. Não criamos
  // dezenas de milhares de <option> ao abrir a tabela.
  const [activeArea, setActiveArea] = useState(null);
  const run = sanitizeNuzlocke(nuzlocke, validAreas, validPokemonIds);
  const summary = nuzlockeSummary(run);
  const dupes = duplicateSpecies(run);
  const update = (area, patch) => setNuzlocke(setEncounter(run, area, patch));
  return (
    <div className="nuzlocke">
      <div className="nuzlocke-intro">
        <div>
          <h3>
            <Skull size={18} /> Desafio Nuzlocke
          </h3>
          <ul>
            {NUZLOCKE_RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </div>
        <div className="nuzlocke-summary">
          <span>
            <Footprints size={15} /> <strong>{summary.total}</strong> encontros
          </span>
          <span className="alive">
            <Heart size={15} /> <strong>{summary.alive}</strong> vivos
          </span>
          <span>
            <Archive size={15} /> <strong>{summary.boxed}</strong> no PC
          </span>
          <span className="fainted">
            <Skull size={15} /> <strong>{summary.fainted}</strong> perdidos
          </span>
          {summary.total > 0 && (
            <button
              className="text-button"
              onClick={() => {
                if (window.confirm('Apagar todos os registros do Nuzlocke?'))
                  setNuzlocke({ startedAt: null, encounters: {} });
              }}
            >
              <Trash2 size={14} /> Recomeçar desafio
            </button>
          )}
        </div>
      </div>
      <div className="nuzlocke-table-wrap">
        <table className="nuzlocke-table">
          <thead>
            <tr>
              <th>Destino</th>
              <th>Primeiro encontro</th>
              <th>Apelido</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {encounterAreas.map((area) => {
              const entry = run.encounters[area.id];
              const p = entry && byId[entry.pokemonId];
              const manual = p && !area.pokemonIds.includes(p.id);
              return (
                <tr key={area.id} className={entry ? `status-${entry.status}` : ''}>
                  <th scope="row">
                    <strong>{area.name}</strong>
                    <small>{area.pt}</small>
                  </th>
                  <td>
                    <span className="nuzlocke-pokemon">
                      {p ? (
                        <button onClick={() => onPokemon(p.id)} aria-label={`Ver ${p.name}`}>
                          <PokemonSprite id={p.id} />
                        </button>
                      ) : (
                        <span className="nuzlocke-empty-sprite" aria-hidden="true" />
                      )}
                      <select
                        aria-label={`Primeiro encontro em ${area.name}`}
                        value={entry?.pokemonId || ''}
                        onPointerDown={() => setActiveArea(area.id)}
                        onFocus={() => setActiveArea(area.id)}
                        onChange={(e) =>
                          update(
                            area.id,
                            e.target.value ? { pokemonId: Number(e.target.value) } : null,
                          )
                        }
                      >
                        <option value="">— Ainda não —</option>
                        <optgroup label="Encontros da área · PBA Wiki e Coop">
                          {area.pokemonIds.map((id) => (
                            <option key={id} value={id}>
                              #{pad(id)} {byId[id].name}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Pokédex nacional · registro manual">
                          {activeArea === area.id ? (
                            <PokemonOptions exclude={area.pokemonIds} />
                          ) : (
                            manual && (
                              <option value={p.id}>
                                #{pad(p.id)} {p.name}
                              </option>
                            )
                          )}
                        </optgroup>
                      </select>
                    </span>
                    {manual && <small>Registro manual</small>}
                    {p && dupes.has(p.id) && (
                      <small className="nuzlocke-dupe">
                        <AlertTriangle size={11} /> Espécie repetida
                      </small>
                    )}
                  </td>
                  <td>
                    <input
                      aria-label={`Apelido do encontro em ${area.name}`}
                      value={entry?.nickname || ''}
                      maxLength={16}
                      disabled={!entry}
                      placeholder={entry ? 'Apelido' : ''}
                      onChange={(e) => update(area.id, { nickname: e.target.value })}
                    />
                  </td>
                  <td>
                    <select
                      aria-label={`Situação do encontro em ${area.name}`}
                      value={entry?.status || 'alive'}
                      disabled={!entry}
                      onChange={(e) => update(area.id, { status: e.target.value })}
                    >
                      {Object.entries(NUZLOCKE_STATUS).map(([id, s]) => (
                        <option key={id} value={id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="fine-print">
        <Info size={12} /> Os encontros da PBA Wiki e do mod Coop aparecem primeiro. Os demais
        Pokémon da Pokédex nacional podem ser registrados manualmente, sem confirmar a presença na
        área. O Nuzlocke entra no backup do progresso.
      </p>
    </div>
  );
}

export default function TrainerPage({
  profile,
  caught,
  favorites,
  progress,
  team,
  quizBest,
  nuzlocke,
  setNuzlocke,
  onPokemon,
  onOpenSettings,
  initialTab = 'home',
  journeyEvents,
  onHatch,
  onRemoveHatch,
  onGuide,
  saveResumo = null,
  onImportSave,
  flash,
  navigate,
}) {
  const [tab, setTab] = useState(initialTab);
  const completedAreas = useMemo(() => {
    const missing = missingByGroup(region.groups, caught);
    return region.groups.filter((g) => g.pokemonIds.length && missing[g.id] === 0).length;
  }, [caught.join(',')]);
  const run = sanitizeNuzlocke(nuzlocke, validAreas, validPokemonIds);
  const achievements = computeAchievements({
    pokemon,
    caught,
    favorites,
    progress,
    chapters: chapters.length,
    team,
    quizBest,
    completedAreas,
    nuzlockeEncounters: Object.keys(run.encounters).length,
  });
  const summary = achievementSummary(achievements);
  const homeModel = useMemo(() => trainerHomeModel(saveResumo), [saveResumo]);
  const manualHome = {
    capturados: caught.length,
    totalDex: dexCount,
    percentualCapturas: dexCount ? (caught.length / dexCount) * 100 : 0,
    indicadores: [
      {
        id: 'conquistas',
        label: 'Conquistas da wiki',
        valor: summary.unlocked,
        total: summary.total,
        percentual: summary.percent,
        detalhe: 'medalhas pelo seu progresso no PokéAtlas',
      },
      {
        id: 'etapas',
        label: 'Etapas da jornada',
        valor: progress.length,
        total: chapters.length,
        percentual: chapters.length ? (progress.length / chapters.length) * 100 : 0,
        detalhe: 'capítulos do guia marcados como concluídos',
      },
      {
        id: 'destinos',
        label: 'Destinos completos em Kanto',
        valor: completedAreas,
        total: region.groups.filter((g) => g.pokemonIds.length).length,
        percentual: (() => {
          const total = region.groups.filter((g) => g.pokemonIds.length).length;
          return total ? (completedAreas / total) * 100 : 0;
        })(),
        detalhe: 'áreas com todos os encontros capturados',
      },
    ],
  };
  return (
    <section className="trainer-page">
      <TrainerHeroCard
        profile={profile}
        model={homeModel}
        manualLine={`${caught.length} capturas · ${summary.unlocked} conquistas · ${progress.length}/${chapters.length} etapas`}
        onOpenSettings={onOpenSettings}
        onImportSave={() => setTab('diary')}
      />
      <SectionTabs
        label="Seções do treinador"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'home', label: 'Início', icon: Home },
          { id: 'achievements', label: 'Conquistas', icon: Award },
          { id: 'diary', label: 'Diário da jornada', icon: Footprints },
          { id: 'missing', label: 'O que falta', icon: Compass },
          { id: 'tip', label: 'Dica por localização', icon: MapPin },
          { id: 'team', label: 'Minha equipe', icon: Swords },
          { id: 'shiny', label: 'Caça Shiny', icon: Sparkles },
          { id: 'daycare', label: 'Creche e Talentos', icon: Sprout },
          { id: 'card', label: 'Cartão do treinador', icon: IdCard },
          { id: 'stats', label: 'Estatísticas', icon: BarChart3 },
          { id: 'nuzlocke', label: 'Nuzlocke', icon: Skull },
        ]}
      >
        {tab === 'home' && (
          <TrainerHome
            model={homeModel}
            manual={manualHome}
            onSelectTab={setTab}
            navigate={navigate}
            onPokemon={onPokemon}
          />
        )}
        {tab === 'diary' && (
          <div className="diary-stack">
            <SaveImportPanel resumo={saveResumo} onImport={onImportSave} flash={flash} />
            <JourneyDiary
              events={journeyEvents}
              caught={caught}
              progress={progress}
              onPokemon={onPokemon}
              onGuide={onGuide}
              onHatch={onHatch}
              onRemoveHatch={onRemoveHatch}
            />
          </div>
        )}
        {tab === 'missing' && <WhatsMissing saveResumo={saveResumo} navigate={navigate} />}
        {tab === 'tip' && (
          <LocationTip saveResumo={saveResumo} navigate={navigate} onPokemon={onPokemon} />
        )}
        {tab === 'team' && (
          <MyTeam saveResumo={saveResumo} navigate={navigate} onPokemon={onPokemon} />
        )}
        {tab === 'shiny' && (
          <ShinyPersonal saveResumo={saveResumo} navigate={navigate} onPokemon={onPokemon} />
        )}
        {tab === 'daycare' && <DaycareTalents saveResumo={saveResumo} navigate={navigate} />}
        {tab === 'card' && <TrainerCard saveResumo={saveResumo} navigate={navigate} />}
        {tab === 'achievements' && <Achievements achievements={achievements} />}
        {tab === 'stats' && <Stats caught={caught} completedAreas={completedAreas} />}
        {tab === 'nuzlocke' && (
          <Nuzlocke nuzlocke={nuzlocke} setNuzlocke={setNuzlocke} onPokemon={onPokemon} />
        )}
      </SectionTabs>
    </section>
  );
}
