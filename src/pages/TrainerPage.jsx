import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Skull,
  Lock,
  CheckCircle2,
  Info,
  Trash2,
  AlertTriangle,
  Heart,
  Archive,
  Footprints,
} from 'lucide-react';
import { pokemon, pokemonById as byId, validPokemonIds, dexCount } from '../pokedex.js';
import PokemonOptions from '../components/PokemonOptions.jsx';
import JourneyDiary from '../components/JourneyDiary.jsx';
import SaveImportPanel from '../components/SaveImportPanel.jsx';
import BackupPanel from '../components/BackupPanel.jsx';
import TrainerProfileEditor from '../TrainerProfileEditor.jsx';
import { WhatsMissing, LocationTip } from '../components/SaveProgressPanel.jsx';
import {
  MyTeam,
  ShinyPersonal,
  DaycareTalents,
  TrainerCard,
} from '../components/SavePersonalPanel.jsx';
import PokemonSprite from '../components/PokemonSprite.jsx';
import TrainerHome, { TrainerHeroCard } from '../components/TrainerHome.jsx';
import SaveEnrichment from '../components/SaveEnrichment.jsx';
import { TRAINER_TOOLS, trainerHomeModel } from '../trainerHome.js';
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
        {achievements.map((a, index) => (
          <li
            key={a.id}
            className={a.unlocked ? 'unlocked' : ''}
            style={{ '--ach-delay': `${Math.min(index, 14) * 55}ms` }}
          >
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
  const [statusFilter, setStatusFilter] = useState('all');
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
      <div className="nuzlocke-filters" role="group" aria-label="Filtrar destinos pela situação">
        {[
          ['all', 'Todos os destinos'],
          ['empty', 'Sem encontro'],
          ...Object.entries(NUZLOCKE_STATUS).map(([id, status]) => [id, status.short]),
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`nuzlocke-filter filter-${id}${statusFilter === id ? ' is-selected' : ''}`}
            aria-pressed={statusFilter === id}
            onClick={() => setStatusFilter(id)}
          >
            {label}
          </button>
        ))}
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
            {encounterAreas
              .filter((area) => {
                if (statusFilter === 'all') return true;
                const entry = run.encounters[area.id];
                return statusFilter === 'empty' ? !entry : entry?.status === statusFilter;
              })
              .map((area) => {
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
  onSaveProfile,
  initialTab = 'home',
  journeyEvents,
  onHatch,
  onRemoveHatch,
  onGuide,
  saveResumo = null,
  talentPlan,
  onImportSave,
  flash,
  navigate,
}) {
  const [tab, setTab] = useState(initialTab);
  const pageRef = useRef(null);
  // Sem barra de abas: a navegação é pelos cartões de ferramentas da página
  // inicial, e cada ferramenta tem botão de voltar para o Meu Treinador.
  const openTool = (id) => {
    setTab(id);
    requestAnimationFrame(() =>
      pageRef.current?.scrollIntoView({ block: 'start', behavior: 'auto' }),
    );
  };
  const currentTool = TRAINER_TOOLS.find((tool) => tool.tab === tab);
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
    <section className="trainer-page" ref={pageRef}>
      <TrainerHeroCard
        profile={profile}
        model={homeModel}
        manualLine={`${caught.length} capturas · ${summary.unlocked} conquistas · ${progress.length}/${chapters.length} etapas`}
        onCustomize={() => openTool('customize')}
      />
      {tab === 'home' ? (
        <>
          <TrainerHome
            model={homeModel}
            manual={manualHome}
            onSelectTab={openTool}
            navigate={navigate}
            onPokemon={onPokemon}
          />
          <SaveEnrichment saveResumo={saveResumo} onOpenCard={() => openTool('card')} />
        </>
      ) : (
        <div className="trainer-tool-view">
          <nav className="trainer-back" aria-label="Navegação do Meu Treinador">
            <button type="button" className="trainer-back-button" onClick={() => openTool('home')}>
              <ArrowLeft size={16} aria-hidden="true" /> Meu treinador
            </button>
            {currentTool && (
              <span className="trainer-current-tool" aria-current="page">
                <span aria-hidden="true">{currentTool.emoji}</span> {currentTool.titulo}
              </span>
            )}
          </nav>
          <div>
            {tab === 'customize' && (
              <div className="diary-stack trainer-customize">
                <TrainerProfileEditor
                  profile={profile}
                  saveName={saveResumo?.treinador?.nome}
                  onSave={onSaveProfile}
                />
                <SaveImportPanel resumo={saveResumo} onImport={onImportSave} flash={flash} />
                <BackupPanel flash={flash} />
              </div>
            )}
            {tab === 'diary' && (
              <div className="diary-stack">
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
            {tab === 'daycare' && (
              <DaycareTalents saveResumo={saveResumo} navigate={navigate} talentPlan={talentPlan} />
            )}
            {tab === 'card' && <TrainerCard saveResumo={saveResumo} navigate={navigate} />}
            {tab === 'achievements' && <Achievements achievements={achievements} />}
            {tab === 'stats' && <Stats caught={caught} completedAreas={completedAreas} />}
            {tab === 'nuzlocke' && (
              <Nuzlocke nuzlocke={nuzlocke} setNuzlocke={setNuzlocke} onPokemon={onPokemon} />
            )}
          </div>
        </div>
      )}
    </section>
  );
}
