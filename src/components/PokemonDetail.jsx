import { pokedexSpriteScaleStyle } from '../pokedexSpriteScale.js';
import PokemonSprite from './PokemonSprite.jsx';
import React, { Suspense, lazy, useState } from 'react';
import PokemonVariant from './PokemonVariant.jsx';
import lycanrocForms from '../data/pue-lycanroc-forms.json' with { type: 'json' };
import { pokemon, pokemonById } from '../pokedex.js';
import { typeColors, typeNames, pad, descriptions } from '../lib';
import { defenseMatchups } from '../typeChart';
import PokemonLocations from '../PokemonLocations';
import SectionTabs from './SectionTabs.jsx';
import { daycareSpecies } from '../pueDaycare.js';
import { canBreed } from '../puePair.js';
import pueAbilities from '../data/pue-abilities.json' with { type: 'json' };
import pueHiddenAbilities from '../data/pue-hidden-abilities.json' with { type: 'json' };
import puePokedex from '../data/pue-pokedex.json' with { type: 'json' };
import pueTypeChart from '../data/pue-type-chart.json' with { type: 'json' };
import TypeBadge from '../TypeBadge.jsx';
import Modal from './Modal.jsx';
import Pokeball from './Pokeball.jsx';

// Golpes e build dependem de dados maiores; carregam só quando a aba é aberta.
const PokemonMoves = lazy(() => import('./PokemonMoves.jsx'));
const PokemonBuildTab = lazy(() => import('./PokemonBuildTab.jsx'));
import {
  Heart,
  Users,
  MapPin,
  UserMinus,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Info,
} from 'lucide-react';

function AbilityDetails({ pokemon, onOpenEggPlanner }) {
  const gameIds = pueAbilities.species[pokemon.id];
  const referenceNames = new Map(
    pokemon.abilities.map((name) => [name.toLowerCase().replace(/[^a-z0-9]/g, ''), name]),
  );
  const hiddenId = pueHiddenAbilities.species[pokemon.id];
  const abilities =
    gameIds?.map((id) => ({
      name:
        referenceNames.get(id.replaceAll('_', '')) ||
        id.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
      effect: pueAbilities.effects[id],
    })) ?? pokemon.abilities.map((name) => ({ name }));
  if (hiddenId && !gameIds?.includes(hiddenId)) {
    abilities.push({
      name:
        referenceNames.get(hiddenId.replaceAll('_', '')) ||
        hiddenId.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
      effect: pueAbilities.effects[hiddenId],
      hidden: true,
    });
  }
  return (
    <section>
      <div className="detail-section-label">
        {gameIds ? 'Habilidades cadastradas no PUE' : 'Habilidades de referência'}
      </div>
      <div className="abilities">
        {abilities.map(({ name, hidden }) => (
          <span key={name}>
            <Sparkles size={14} />
            {name}
            {hidden ? ' (oculta)' : ''}
          </span>
        ))}
      </div>
      {hiddenId && (
        <>
          <p className="fine-print">
            Habilidade Oculta: selvagem comum tem 1 em 100 de chance de vir com ela; na creche, a
            mãe (ou o pai que não é Ditto) com a oculta passa para 60% dos filhotes.
          </p>
          {onOpenEggPlanner && (
            <button
              type="button"
              className="secondary-button capture-breeding"
              onClick={onOpenEggPlanner}
            >
              Planejar ovo com a oculta de {pokemon.name}
            </button>
          )}
        </>
      )}
      {abilities.some(({ effect }) => effect) && (
        <details className="battle-move-details">
          <summary>Efeitos no combate do PUE</summary>
          <ul>
            {abilities
              .filter(({ effect }) => effect)
              .map(({ name, effect, hidden }) => (
                <li key={name}>
                  <strong>
                    {name}
                    {hidden ? ' (oculta)' : ''}.
                  </strong>{' '}
                  {effect}
                </li>
              ))}
          </ul>
        </details>
      )}
    </section>
  );
}

// A mesma condição é exibida ao navegar nos dois sentidos da linha evolutiva.
const evolutionConditions = {
  'level up in a Magnetic Field area': 'Subir de nível em uma área magnética',
  'level up near a Mossy Rock': 'Subir de nível perto de Mossy Rock',
  'level up near an Icy Rock': 'Subir de nível perto de Icy Rock',
  'High Affection and knowing Fairy move': 'Afeição alta e um golpe do tipo Fada',
  'hold Oval Stone, Daytime': 'Subir de nível de dia com Oval Stone',
};

function evolutionLabel(method = '') {
  return (
    evolutionConditions[method] ||
    method
      .replace(/^Level /, 'Nível ')
      .replace('Attack', 'Ataque')
      .replace('Defense', 'Defesa')
      .replace(/^high Friendship/, 'Amizade alta')
      .replace(', Daytime', ' de dia')
      .replace(', Nighttime', ' à noite')
      .replace(/^after (.+) learned$/, 'Após aprender $1')
      .replace(/^use /, 'Usar ')
      .replace(/^trade holding /, 'Troca com ')
      .replace(/^Trade$/, 'Troca')
  );
}

const displayId = (id) =>
  String(id)
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
function pueEvolutionLabel({ method, item, level, pue }) {
  const rules = pue ?? {};
  const stage = rules.nivel ?? (!pue && (!method || method === 'level') ? level : undefined);
  const labels = {
    hora: (value) => (value === 'noite' ? 'À noite' : value === 'dia' ? 'De dia' : value),
    amizade: (value) => 'Amizade ≥ ' + value,
    segura: (value) => 'Segurando ' + displayId(value),
    genero: (value) => (value === 'male' ? 'Macho' : value === 'female' ? 'Fêmea' : value),
    golpe: (value) => 'Conhecer ' + displayId(value),
    golpe_tipo: (value) => 'Golpe do tipo ' + (typeNames[displayId(value)] ?? value),
    time_especie: (value) => value + ' na equipe',
    time_tipo: (value) => 'Pokémon ' + (typeNames[displayId(value)] ?? value) + ' na equipe',
    chuva: () => 'Sob chuva',
    atq_def: (value) =>
      value > 0
        ? 'Ataque maior que Defesa'
        : value < 0
          ? 'Ataque menor que Defesa'
          : 'Ataque igual à Defesa',
    usos: (value) =>
      Object.entries(value)
        .map(([move, count]) => displayId(move) + ' ×' + count)
        .join(', '),
    sorteio: () => 'Resultado individual do Pokémon',
  };
  const action =
    method === 'item'
      ? 'Usar ' + displayId(item)
      : method === 'trade'
        ? 'Trocar'
        : method === 'shed'
          ? 'Ao evoluir para Ninjask, com vaga e Poké Bola'
          : method === 'moonlight'
            ? 'Sob a luz da lua'
            : 'Subir de nível';
  return [
    action,
    stage && 'Nv. ' + stage,
    ...Object.entries(rules)
      .filter(([key]) => labels[key])
      .map(([key, value]) => labels[key](value)),
  ]
    .filter(Boolean)
    .join(' · ');
}

const pueEvolutionParents = new Map();
for (const [id, entry] of Object.entries(puePokedex.species)) {
  for (const evolution of entry.evolution ?? []) {
    if (evolution.id && !pueEvolutionParents.has(evolution.id)) {
      pueEvolutionParents.set(evolution.id, {
        id: Number(id),
        method: pueEvolutionLabel(evolution),
      });
    }
  }
}

// Informação específica da forma extraída de species.json (PUE 1.4.0c).
// O ID nacional permanece 745, sem interferir em progresso, equipe ou builds.
function LycanrocFormDetails({ form }) {
  const name = (id) => id.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  const labels = { hp: 'HP', atk: 'Ataque', def: 'Defesa', spa: 'Atq. Esp.', spd: 'Def. Esp.', spe: 'Velocidade' };
  return (
    <section className="lycanroc-form-details" aria-label="Dados da forma selecionada">
      <h3>{form.label} <small>· PUE 1.4.0c</small></h3>
      <p><strong>Evolução de Rockruff</strong> · Nv. {form.level} · <span>{form.period}</span></p>
      <dl className="lycanroc-form-stats">
        {Object.entries(form.stats).map(([key, value]) => (
          <div key={key}><dt>{labels[key]}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <p><strong>Habilidades cadastradas:</strong> {form.abilities.map(name).join(', ')}</p>
      {form.hiddenAbility && <p><strong>Habilidade oculta:</strong> {name(form.hiddenAbility)}</p>}
      <p className="fine-print">As demais abas e os dados gerais abaixo continuam sendo da forma diurna.</p>
    </section>
  );
}

export default function PokemonDetail({
  p,
  onClose,
  caught,
  favorite,
  toggleCaught,
  toggleFavorite,
  onSelect,
  still,
  initialTab = 'about',
  inTeam = false,
  teamFull = false,
  onToggleTeam,
  onOpenTeam,
  onMapLink,
  captureTarget,
  onAddCaptureTarget,
  onOpenCaptureRoute,
  onOpenBreeding,
  onOpenEggPlanner,
}) {
  const [tab, setTab] = useState(initialTab);
  const [formKey, setFormKey] = useState('base');
  const displayedForm = p.id === 745 ? lycanrocForms[formKey] : null;
  const position = pokemon.findIndex((entry) => entry.id === p.id);
  const game = puePokedex.species[p.id];
  const types = game ? game.types.map(displayId) : p.types;
  const stats = game
    ? ['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map((key) => [key, game.base[key]])
    : Object.entries(p.stats);
  const parent = game
    ? pueEvolutionParents.get(p.id)
    : p.evolution.prev && { id: p.evolution.prev[0], method: evolutionLabel(p.evolution.prev[1]) };
  const prev = parent && pokemonById[parent.id];
  const next = (
    game
      ? game.evolution.map((entry) => [entry.id, pueEvolutionLabel(entry)])
      : (p.evolution.next || []).map(([id, method]) => [id, evolutionLabel(method)])
  )
    .map(([id, method]) => ({ p: pokemonById[id], method }))
    .filter((x) => x.p);
  const matchups = game
    ? Object.keys(pueTypeChart).map((type) => ({
        type: displayId(type),
        multiplier: game.types.reduce((mult, def) => mult * (pueTypeChart[type][def] ?? 1), 1),
      }))
    : defenseMatchups(p.types);
  return (
    <Modal onClose={onClose} className="pokemon-modal" label={`Detalhes de ${p.name}`}>
      <div className="detail-hero" style={{ '--poke-color': typeColors[types[0]] }}>
        <span className="eyebrow">
          {game
            ? 'POKÉDEX DO PUE'
            : p.special
              ? 'POKÉMON ULTIMATE EVOLVED COOP'
              : p.referenceOnly
                ? 'POKÉDEX NACIONAL · REFERÊNCIA'
                : 'POKÉDEX DE KANTO'}{' '}
          <span>· Nº {pad(p.id)}</span>
        </span>
        <div className="detail-hero-row">
          <div>
            <h1>{p.name}</h1>
            <div className="type-row">
              {types.map((t) => (
                <TypeBadge key={t} type={t} />
              ))}
            </div>
            <div className="detail-measure">
              <span>
                {displayedForm ? `${displayedForm.height.toFixed(1)} m` : p.height}
                <small>Altura</small>
              </span>
              <span>
                {displayedForm ? `${displayedForm.weight.toFixed(1)} kg` : p.weight}
                <small>Peso</small>
              </span>
            </div>
          </div>
          <PokemonVariant p={p} still={still} onFormChange={p.id === 745 ? setFormKey : undefined} />
        </div>
        {displayedForm && <LycanrocFormDetails form={displayedForm} />}
      </div>
      <div className="detail-actions">
        <button
          className={caught ? 'primary-button captured' : 'primary-button'}
          onClick={toggleCaught}
        >
          {caught ? <CheckCircle2 size={17} /> : <Pokeball size={19} />}{' '}
          {caught ? 'Capturado' : 'Marcar como capturado'}
        </button>
        <button
          className={`secondary-button ${favorite ? 'favorite-active' : ''}`}
          onClick={toggleFavorite}
        >
          <Heart size={17} fill={favorite ? 'currentColor' : 'none'} />
          {favorite ? 'Favorito' : 'Favoritar'}
        </button>
        {onAddCaptureTarget && (
          <button
            type="button"
            className="secondary-button"
            onClick={captureTarget ? onOpenCaptureRoute : () => onAddCaptureTarget()}
          >
            <MapPin size={17} aria-hidden="true" />
            {captureTarget ? 'Abrir roteiro de captura' : 'Adicionar ao roteiro'}
          </button>
        )}
        {onToggleTeam && (
          <button
            className={`secondary-button ${inTeam ? 'team-active' : ''}`}
            onClick={onToggleTeam}
            disabled={!inTeam && teamFull}
            title={!inTeam && teamFull ? 'Sua equipe já tem 6 Pokémon' : undefined}
          >
            {inTeam ? <UserMinus size={17} /> : <Users size={17} />}
            {inTeam ? 'Remover da equipe' : 'Adicionar à equipe'}
          </button>
        )}
      </div>
      <SectionTabs
        label="Ficha do Pokémon"
        className="detail-tabs"
        tabs={[
          { id: 'about', label: 'Informações' },
          { id: 'locations', label: 'Onde encontrar' },
          { id: 'moves', label: 'Golpes' },
          { id: 'build', label: 'Melhor build' },
          { id: 'evolution', label: 'Evoluções' },
        ]}
        value={tab}
        onChange={setTab}
      >
        <div className="detail-content">
          {tab === 'about' && (
            <>
              <p className="fine-print">Descrição de referência externa (não é texto confirmado do PUE).</p>
              <p className="pokemon-description">
                {descriptions[p.id] ||
                  (p.referenceOnly
                    ? `${p.name} integra a Pokédex nacional. Sua disponibilidade em Pokémon Ultimate Evolved não foi confirmada.`
                    : `${p.name} faz parte dos 151 Pokémon originais de Kanto. Consulte os atributos de FireRed/LeafGreen e os locais de encontro nas outras abas para planejar sua equipe.`)}
              </p>
              <AbilityDetails pokemon={p} onOpenEggPlanner={onOpenEggPlanner} />
              <h3>
                Atributos base <span>{game ? 'PUE · atributos revalidados em 1.4.0c' : 'Referência'}</span>
              </h3>
              <div className="stat-list">
                {stats.map(([name, value], i) => (
                  <div className="stat" key={name}>
                    <span>
                      {
                        ['HP', 'Ataque', 'Defesa', 'Atq. especial', 'Def. especial', 'Velocidade'][
                          i
                        ]
                      }
                    </span>
                    <strong>{value}</strong>
                    <div>
                      <i
                        style={{
                          width: `${(value / 255) * 100}%`,
                          background: typeColors[types[0]],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="stat-total">
                Total <strong>{stats.reduce((sum, [, value]) => sum + value, 0)}</strong>
              </div>
              <div className="matchup-section">
                <h3>Fraquezas de tipo</h3>
                <div className="matchup-list">
                  {matchups
                    .filter((x) => x.multiplier > 1)
                    .map((x) => (
                      <span key={x.type}>
                        <TypeBadge type={x.type} />
                        <strong>×{x.multiplier}</strong>
                      </span>
                    ))}
                </div>
                <p className="fine-print">
                  {game ? 'Tabela de tipos do PUE.' : 'Tabela de referência com o tipo Fada.'}{' '}
                  Habilidades como Levitate podem alterar as imunidades.
                </p>
              </div>
            </>
          )}
          {tab === 'locations' && (
            <>
              <PokemonLocations
                p={p}
                onMapLink={onMapLink}
                onAddCaptureTarget={onAddCaptureTarget}
                plannedHref={captureTarget?.href}
              />
              {p.id === 349 && (
                <div className="info-note">
                  <h3>Jogos oficiais</h3>
                  <a
                    className="text-button"
                    href="#feebas"
                    onClick={(event) => {
                      if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey)
                        onClose();
                    }}
                  >
                    Abrir diário dos Pontos de Feebas
                  </a>
                </div>
              )}
              {p.id === 132 && (
                <div className="info-note">
                  <h3>Ditto disfarçado</h3>
                  <p>
                    No PUE, todo Ditto selvagem nasce disfarçado de outra espécie e só se revela na
                    captura ou no desmaio. Os encontros marcados como “Disfarçado” acima são as
                    áreas furtivas, onde qualquer encontro de terra pode ser ele.
                  </p>
                  <a
                    className="text-button"
                    href="#ditto"
                    onClick={(event) => {
                      if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey)
                        onClose();
                    }}
                  >
                    Abrir o guia do Ditto disfarçado
                  </a>
                </div>
              )}
              {daycareSpecies[p.id] && canBreed(p.id) && onOpenBreeding && (
                <button
                  type="button"
                  className="secondary-button capture-breeding"
                  onClick={onOpenBreeding}
                >
                  Simular {p.name} no PokeCriação
                </button>
              )}
            </>
          )}
          {(tab === 'moves' || tab === 'build') && (
            <Suspense fallback={<p className="subtle">Carregando…</p>}>
              {tab === 'moves' ? (
                <PokemonMoves p={p} />
              ) : (
                <PokemonBuildTab p={p} onOpenTeam={onOpenTeam} />
              )}
            </Suspense>
          )}
          {tab === 'evolution' && (
            <>
              <h3>Linha evolutiva</h3>
              <p className="subtle">Selecione um Pokémon para abrir sua ficha.</p>
              <div className="evolution-line">
                {prev && (
                  <>
                    <button onClick={() => onSelect(prev.id)}>
                      <PokemonSprite id={prev.id} alt={prev.name} style={pokedexSpriteScaleStyle(prev.id)} />
                      <strong>{prev.name}</strong>
                      <small>{parent.method}</small>
                    </button>
                    <ArrowRight size={19} />
                  </>
                )}
                <button className="current" onClick={() => {}}>
                  <PokemonSprite id={p.id} alt={p.name} style={pokedexSpriteScaleStyle(p.id)} />
                  <strong>{p.name}</strong>
                  <small>Você está aqui</small>
                </button>
                {next.map(({ p: np, method }) => (
                  <React.Fragment key={np.id + '-' + method}>
                    <ArrowRight size={19} />
                    <button onClick={() => onSelect(np.id)}>
                      <PokemonSprite id={np.id} alt={np.name} style={pokedexSpriteScaleStyle(np.id)} />
                      <strong>{np.name}</strong>
                      <small>{method}</small>
                    </button>
                  </React.Fragment>
                ))}
              </div>
              {!prev && !next.length && (
                <div className="info-note">
                  <Info size={17} />
                  <p>Nenhuma evolução registrada nesta Pokédex.</p>
                </div>
              )}
            </>
          )}
          {['about', 'evolution'].includes(tab) && (
            <p className="source-note">
              <Info size={13} />
              {game
                ? 'Tipos, atributos e evoluções revalidados na extração PUE 1.4.0c. Consulte Onde encontrar para verificar os encontros.'
                : p.referenceOnly
                  ? 'Dados de referência: PokeAPI. A disponibilidade e as regras no Pokémon Ultimate Evolved não foram confirmadas. Sprites: Scarlet/Violet e Mega de Legends: Z-A no PokeStats, com reservas quando necessário.'
                  : p.special
                    ? 'Pokémon adicionado com o mod Pokémon Ultimate Evolved Coop. Atributos, habilidades e evoluções usam dados oficiais de referência; a implementação do mod pode variar. Sprites: Scarlet/Violet e Mega de Legends: Z-A no PokeStats, com reservas quando necessário.'
                    : 'Localizações: PBA Wiki, a partir do Markdown fornecido. Atributos de FireRed/LeafGreen; a linha evolutiva inclui as gerações posteriores. Sprites: Scarlet/Violet e Mega de Legends: Z-A no PokeStats, com reservas quando necessário.'}
            </p>
          )}
        </div>
      </SectionTabs>
      <div className="detail-pagination">
        <button disabled={position === 0} onClick={() => onSelect(pokemon[position - 1].id)}>
          <ChevronLeft size={16} /> Anterior
        </button>
        <span>
          Nº {pad(p.id)} · {position + 1} / {pokemon.length}
        </span>
        <button
          disabled={position === pokemon.length - 1}
          onClick={() => onSelect(pokemon[position + 1].id)}
        >
          Próximo <ChevronRight size={16} />
        </button>
      </div>
    </Modal>
  );
}
