import { useMemo, useState } from 'react';
import { ArrowRight, Check, Egg, Heart, Info, Search, Sparkles } from 'lucide-react';
import SectionTabs from '../components/SectionTabs.jsx';
import PokemonSprite from '../components/PokemonSprite.jsx';
import { normalizeSearch, pad } from '../lib.js';
import { pueNatures } from '../pueBattle.js';
import {
  EGG_PLANNER_VERSION,
  abilityLabel,
  eggById,
  eggCatalogue,
  hiddenRoute,
  planPair,
} from '../eggPlanner.js';
import { eggGroupInfo } from '../eggGroups.js';
import { EggGroupsReference } from './EggGroupsPage.jsx';
import './EggPlannerPage.css';

const GENDER_LABELS = { female: 'Fêmea', male: 'Macho', genderless: 'Sem sexo' };
const pct = (chance) => `${(chance * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
const number = (value) => Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

function SpeciesPicker({ label, value, onChange, highlightGroups = [] }) {
  const [query, setQuery] = useState('');
  const term = normalizeSearch(query);
  const choices = term
    ? eggCatalogue.filter(
        (entry) =>
          entry.id === value ||
          normalizeSearch(entry.name).includes(term) ||
          String(entry.id) === term.replace(/^#?0*/, ''),
      )
    : eggCatalogue;
  const selected = eggById.get(value);
  return (
    <div className="egg-parent-picker">
      <PokemonSprite id={value} alt={selected?.name ?? ''} />
      <div>
        <label className="egg-field">
          <span>{label}</span>
          <span className="egg-search">
            <Search size={15} aria-hidden="true" />
            <input
              aria-label={`Buscar ${label.toLowerCase()}`}
              placeholder="Nome ou número"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </span>
        </label>
        <select
          aria-label={label}
          value={value}
          onChange={(event) => {
            onChange(Number(event.target.value));
            setQuery('');
          }}
        >
          {choices.map((entry) => (
            <option key={entry.id} value={entry.id}>
              #{pad(entry.id)} {entry.name}
              {entry.hiddenAbility ? ' · oculta' : ''}
            </option>
          ))}
        </select>
        {selected && (
          <>
            <span className="egg-group-chips" role="list" aria-label="Grupos de ovo">
              {selected.groups.map((groupId, index) => {
                const shared = highlightGroups.includes(groupId);
                return (
                  <span
                    key={groupId}
                    role="listitem"
                    className={`egg-group-chip${shared ? ' is-shared' : ''}`}
                    title={shared ? 'Grupo em comum com o outro Pokémon' : undefined}
                  >
                    <span
                      className="egg-group-dot"
                      style={{ background: eggGroupInfo(groupId)?.cor ?? 'var(--muted)' }}
                      aria-hidden="true"
                    />
                    {selected.groupLabels[index]}
                    {shared && <Check size={13} aria-hidden="true" />}
                  </span>
                );
              })}
            </span>
            <small>
              {selected.hiddenAbility
                ? `Oculta: ${abilityLabel(selected.hiddenAbility)}`
                : 'Sem oculta no PUE'}
            </small>
          </>
        )}
      </div>
    </div>
  );
}

function ParentControls({ title, entry, gender, setGender, hidden, setHidden, nature, setNature }) {
  return (
    <fieldset className="egg-parent-options">
      <legend>{title}</legend>
      <label className="egg-field">
        <span>Sexo</span>
        <select
          aria-label={`Sexo — ${title}`}
          value={gender}
          onChange={(event) => setGender(event.target.value)}
        >
          {entry.genders.map((option) => (
            <option key={option} value={option}>
              {GENDER_LABELS[option]}
            </option>
          ))}
        </select>
      </label>
      <label className="egg-field">
        <span>Natureza</span>
        <select
          aria-label={`Natureza — ${title}`}
          value={nature}
          onChange={(event) => setNature(event.target.value)}
        >
          {pueNatures.map((option) => (
            <option key={option} value={option}>
              {option.charAt(0).toUpperCase() + option.slice(1)}
            </option>
          ))}
        </select>
      </label>
      <label className="egg-check">
        <input
          type="checkbox"
          checked={hidden && Boolean(entry.hiddenAbility)}
          disabled={!entry.hiddenAbility}
          onChange={(event) => setHidden(event.target.checked)}
        />
        <span>
          Tem a Habilidade Oculta
          {entry.hiddenAbility ? ` (${abilityLabel(entry.hiddenAbility)})` : ' (não cadastrada)'}
        </span>
      </label>
    </fieldset>
  );
}

function PairPlanner({ navigate, onPokemon, preset, setPreset }) {
  const [motherId, setMotherId] = useState(preset?.motherId ?? 25);
  const [fatherId, setFatherId] = useState(preset?.fatherId ?? 132);
  const [motherGender, setMotherGender] = useState(preset?.motherGender ?? 'female');
  const [fatherGender, setFatherGender] = useState(preset?.fatherGender ?? 'genderless');
  const [motherHidden, setMotherHidden] = useState(preset?.motherHidden ?? true);
  const [fatherHidden, setFatherHidden] = useState(preset?.fatherHidden ?? false);
  const [motherNature, setMotherNature] = useState('adamant');
  const [fatherNature, setFatherNature] = useState('jolly');
  const [everstone, setEverstone] = useState('none');
  const [natureTalent, setNatureTalent] = useState(false);
  const [moveTalent, setMoveTalent] = useState(false);
  const [quality, setQuality] = useState('none');
  const [daycareTalent, setDaycareTalent] = useState(0);
  const [hatchTalent, setHatchTalent] = useState(0);
  const [motherKnownMove, setMotherKnownMove] = useState('');
  const [fatherKnownMove, setFatherKnownMove] = useState('');

  const mother = eggById.get(motherId);
  const father = eggById.get(fatherId);
  // Destaque dos chips: o grupo em comum dos dois (sem o “Sem ovos”); com
  // Ditto, valem todos os grupos do parceiro que pode gerar ovo, e o chip
  // do próprio Ditto — é por eles que o casal se conecta.
  const sharedGroups = mother.groups.filter(
    (group) => group !== 'no-eggs' && father.groups.includes(group),
  );
  const dittoHighlights = (entry, other) =>
    other.isDitto && !entry.isDitto
      ? entry.canBreed
        ? entry.groups.filter((group) => group !== 'no-eggs')
        : []
      : entry.isDitto && !other.isDitto && other.canBreed
        ? ['ditto']
        : sharedGroups;
  const motherHighlight = dittoHighlights(mother, father);
  const fatherHighlight = dittoHighlights(father, mother);
  const result = useMemo(
    () =>
      planPair({
        motherId,
        fatherId,
        motherGender,
        fatherGender,
        motherHidden,
        fatherHidden,
        motherNature,
        fatherNature,
        everstone,
        natureTalent,
        moveTalent,
        quality,
        daycareTalent,
        hatchTalent,
        motherKnownMove,
        fatherKnownMove,
      }),
    [
      motherId,
      fatherId,
      motherGender,
      fatherGender,
      motherHidden,
      fatherHidden,
      motherNature,
      fatherNature,
      everstone,
      natureTalent,
      moveTalent,
      quality,
      daycareTalent,
      hatchTalent,
      motherKnownMove,
      fatherKnownMove,
    ],
  );
  const moveCandidates = useMemo(() => {
    const byId = new Map();
    for (const child of result?.offspring ?? []) {
      for (const candidate of child.moveCandidates) {
        const previous=byId.get(candidate.id);
        byId.set(candidate.id,previous?{...candidate,fromMother:previous.fromMother||candidate.fromMother,fromFather:previous.fromFather||candidate.fromFather,alreadyInitial:previous.alreadyInitial&&candidate.alreadyInitial}:candidate);
      }
    }
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [result]);

  const changeMother = (id) => {
    const entry = eggById.get(id);
    setMotherId(id);
    setMotherGender(entry.genders.includes('female') ? 'female' : entry.genders[0]);
    setMotherHidden(Boolean(entry.hiddenAbility));
    setMotherKnownMove('');
    setPreset?.(null);
  };
  const changeFather = (id) => {
    const entry = eggById.get(id);
    setFatherId(id);
    setFatherGender(entry.genders.includes('male') ? 'male' : entry.genders[0]);
    setFatherHidden(false);
    setFatherKnownMove('');
    setPreset?.(null);
  };

  return (
    <div className="egg-layout">
      <section className="egg-panel" aria-labelledby="egg-pair-title">
        <h2 id="egg-pair-title">Monte o casal</h2>
        <p className="egg-explain">
          A fêmea real decide a espécie, independente do campo selecionado. Com Ditto, quem decide é o outro Pokémon — inclusive
          para passar a Habilidade Oculta.
        </p>
        <SpeciesPicker
          label="Pokémon A"
          value={motherId}
          onChange={changeMother}
          highlightGroups={motherHighlight}
        />
        <ParentControls
          title="Pokémon A"
          entry={mother}
          gender={motherGender}
          setGender={setMotherGender}
          hidden={motherHidden}
          setHidden={setMotherHidden}
          nature={motherNature}
          setNature={setMotherNature}
        />
        <div className="egg-heart" aria-hidden="true">
          <Heart size={20} />
        </div>
        <SpeciesPicker
          label="Pokémon B"
          value={fatherId}
          onChange={changeFather}
          highlightGroups={fatherHighlight}
        />
        <ParentControls
          title="Pokémon B"
          entry={father}
          gender={fatherGender}
          setGender={setFatherGender}
          hidden={fatherHidden}
          setHidden={setFatherHidden}
          nature={fatherNature}
          setNature={setFatherNature}
        />

        <fieldset className="egg-options">
          <legend>Item e talentos de Criador</legend>
          <label className="egg-field">
            <span>Everstone (Pedra Eterna)</span>
            <select
              aria-label="Everstone"
              value={everstone}
              onChange={(event) => setEverstone(event.target.value)}
            >
              <option value="none">Ninguém segura</option>
              <option value="mother">Pokémon A segura</option>
              <option value="father">Pokémon B segura</option>
              <option value="both">Os dois seguram</option>
            </select>
          </label>
          <label className="egg-field">
            <span>Ovos de Qualidade</span>
            <select
              aria-label="Ovos de Qualidade"
              value={quality}
              onChange={(event) => setQuality(event.target.value)}
            >
              <option value="none">Sem talento</option>
              <option value="quality1">I — 1 IV perfeito</option>
              <option value="quality2">II — 2 perfeitos + 1 acima da média</option>
              <option value="quality3">III — 3 perfeitos + 2 acima da média</option>
              <option value="lineage">Linhagem Perfeita — 4 perfeitos + 2 acima da média</option>
            </select>
          </label>
          <label className="egg-field">
            <span>Creche Generosa</span>
            <select
              aria-label="Creche Generosa"
              value={daycareTalent}
              onChange={(event) => setDaycareTalent(Number(event.target.value))}
            >
              <option value="0">Sem talento</option>
              <option value="1">Nível 1 — ovo 25% mais cedo</option>
              <option value="2">Nível 2 — ovo na metade do tempo</option>
            </select>
          </label>
          <label className="egg-field">
            <span>Choca Rápido</span>
            <select
              aria-label="Choca Rápido"
              value={hatchTalent}
              onChange={(event) => setHatchTalent(Number(event.target.value))}
            >
              <option value="0">Sem talento</option>
              <option value="1">Nível 1 — 25% menos passos</option>
              <option value="2">Nível 2 — metade dos passos</option>
            </select>
          </label>
          <label className="egg-check">
            <input
              type="checkbox"
              checked={natureTalent}
              onChange={(event) => setNatureTalent(event.target.checked)}
            />
            <span>Talento Natureza Herdada</span>
          </label>
          <label className="egg-check">
            <input
              type="checkbox"
              checked={moveTalent}
              onChange={(event) => setMoveTalent(event.target.checked)}
            />
            <span>Talento Golpe de Herança</span>
          </label>
          {moveTalent && result?.compatible && (
            <>
              <p className="egg-note">Selecione somente um golpe realmente conhecido pelo Pokémon; a lista verifica o learnset do filhote, não garante que o pai tenha aprendido o golpe.</p>
              <label className="egg-field">
                <span>Primeiro golpe elegível que o Pokémon A conhece</span>
                <select
                  aria-label="Golpe conhecido do Pokémon A"
                  value={motherKnownMove}
                  onChange={(event) => setMotherKnownMove(event.target.value)}
                >
                  <option value="">Nenhum / não sei</option>
                  {moveCandidates
                    .filter((candidate) => !candidate.alreadyInitial)
                    .map((candidate) => (
                      <option key={candidate.id} value={candidate.id}>
                        {candidate.name}{candidate.fromMother ? '' : ' · confirme no jogo'}
                      </option>
                    ))}
                </select>
              </label>
              <label className="egg-field">
                <span>Primeiro golpe elegível que o Pokémon B conhece</span>
                <select
                  aria-label="Golpe conhecido do Pokémon B"
                  value={fatherKnownMove}
                  onChange={(event) => setFatherKnownMove(event.target.value)}
                >
                  <option value="">Nenhum / não sei</option>
                  {moveCandidates
                    .filter((candidate) => !candidate.alreadyInitial)
                    .map((candidate) => (
                      <option key={candidate.id} value={candidate.id}>
                        {candidate.name}{candidate.fromFather ? '' : ' · confirme no jogo'}
                      </option>
                    ))}
                </select>
              </label>
            </>
          )}
        </fieldset>
      </section>

      <section
        className="egg-panel egg-result"
        aria-labelledby="egg-result-title"
        aria-live="polite"
      >
        <h2 id="egg-result-title">Resultado do casal</h2>
        {!result?.compatible ? (
          <div className="egg-incompatible" role="status">
            <strong>Este casal não gera ovo.</strong>
            <ul>
              {result?.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
            <p>
              Grupos do Pokémon A: {mother.groupLabels.join(' + ')} · Grupos do Pokémon B:{' '}
              {father.groupLabels.join(' + ')}.
            </p>
          </div>
        ) : (
          <>
            <p className="egg-compatible" role="status">
              <strong>Casal compatível</strong> —{' '}
              {result.kind === 'same'
                ? 'mesma espécie, ovo mais rápido.'
                : result.hasDitto
                  ? 'Ditto com parceiro que pode ter ovo.'
                  : `grupo em comum: ${result.sharedGroupLabels.join(' e ')}.`}
            </p>
            <div className="egg-offspring-grid">
              {result.offspring.map((child) => (
                <article className="egg-child" key={child.entry.id}>
                  <button type="button" onClick={() => onPokemon?.(child.entry.id)}>
                    <PokemonSprite id={child.entry.id} alt="" />
                    <span>
                      <strong>{child.entry.name}</strong>
                      <small>
                        {result.offspring.length > 1 ? `${pct(child.chance)} dos ovos · ` : ''}
                        nível 5 (referência histórica)
                      </small>
                    </span>
                  </button>
                  <h3>Habilidades possíveis</h3>
                  <ul className="egg-ability-list">
                    {child.abilities.map((ability) => (
                      <li key={ability.id} className={ability.hidden ? 'is-hidden' : ''}>
                        <span>
                          {ability.hidden && <Sparkles size={14} aria-hidden="true" />}
                          {ability.name}
                          {ability.hidden ? ' (oculta)' : ''}
                        </span>
                        <strong>{pct(ability.chance)}</strong>
                      </li>
                    ))}
                  </ul>
                  <h3>Golpes ao nascer</h3>
                  <p>{child.finalMoves.map((move) => move.name).join(' · ') || 'A informar'}</p>
                  {child.inheritedMove ? (
                    <p className="egg-note">
                      {child.inheritedMove.name} entra pelo talento Golpe de Herança
                      {child.initialMoves.length >= 4
                        ? `, substituindo ${child.initialMoves[0].name}.`
                        : '.'}
                    </p>
                  ) : (
                    <p className="egg-note">
                      São os últimos golpes de nível até o 5. Sem Golpe de Herança, não há golpe
                      extra dos pais.
                    </p>
                  )}
                </article>
              ))}
            </div>

            <dl className="egg-facts">
              <div>
                <dt>Chance de Habilidade Oculta</dt>
                <dd>{pct(result.hiddenChance)}</dd>
              </div>
              <div>
                <dt>Ovo pronto na Creche</dt>
                <dd>
                  {number(result.timing.gameDays[0])}–{number(result.timing.gameDays[1])} dias do
                  jogo
                  <small>
                    ≈ {number(result.timing.playedMinutes[0])}–
                    {number(result.timing.playedMinutes[1])} min jogados
                  </small>
                </dd>
              </div>
              <div>
                <dt>Para chocar</dt>
                <dd>
                  {result.hatch.steps.toLocaleString('pt-BR')} passos (referência histórica)
                  <small>≈ {result.hatch.metres.toLocaleString('pt-BR')} m andando (referência histórica)</small>
                </dd>
              </div>
              <div>
                <dt>IVs garantidos</dt>
                <dd>
                  {result.quality.perfect} perfeito{result.quality.perfect === 1 ? '' : 's'}
                  {result.quality.above ? ` + ${result.quality.above} acima da média` : ''}
                  <small>{result.quality.label}</small>
                </dd>
              </div>
            </dl>
            <p className="egg-note">
              <strong>Natureza:</strong> {result.nature.text}
            </p>
            <p className="egg-note">
              <strong>IVs:</strong> cada atributo vem sorteado da mãe ou do pai e recebe a variação
              do jogo (40% igual, 20% +1 a +5, 30% −1 a −5, 10% −6 a −10, limitado a 0–31). Os bônus
              de qualidade são aplicados nos melhores atributos sorteados.
            </p>
            {result.tips.map((tip) => (
              <p className="egg-tip" key={tip}>
                <Info size={15} aria-hidden="true" /> {tip}
              </p>
            ))}
          </>
        )}
        <div className="egg-links">
          <button type="button" className="secondary-button" onClick={() => navigate?.('breeding')}>
            Simular IVs no PokeCriação <ArrowRight size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate?.('trainer/creche')}
          >
            Ver minha Creche e Talentos
          </button>
        </div>
      </section>
    </div>
  );
}

function ReversePlanner({ initialTarget, onUsePair }) {
  const [targetId, setTargetId] = useState(eggById.has(initialTarget) ? initialTarget : 25);
  const route = useMemo(() => hiddenRoute(targetId), [targetId]);
  const eggNames = route.eggEntries.map((entry) => entry.name).join(' ou ');
  const hiddenNames = route.eggEntries
    .filter((entry) => entry.hiddenAbility)
    .map((entry) => `${entry.name}: ${abilityLabel(entry.hiddenAbility)}`)
    .join(' · ');
  const motherExample = route.femaleHiddenFamily[0];
  const anyHiddenExample = route.hiddenFamily[0];
  const partnerExample = route.partners[0];

  return (
    <div className="egg-layout">
      <section className="egg-panel" aria-labelledby="egg-target-title">
        <h2 id="egg-target-title">Qual oculta você quer?</h2>
        <p className="egg-explain">
          Escolha o Pokémon alvo. A busca mostra quem precisa ter a oculta para o ovo ter 60% de
          chance de herdá-la.
        </p>
        <SpeciesPicker label="Pokémon alvo" value={targetId} onChange={setTargetId} />
      </section>
      <section
        className="egg-panel egg-result"
        aria-labelledby="egg-route-title"
        aria-live="polite"
      >
        <h2 id="egg-route-title">Caminho para {route.target.name}</h2>
        {!route.hasHidden ? (
          <div className="egg-incompatible" role="status">
            <strong>
              {eggNames} não tem Habilidade Oculta cadastrada no PUE {EGG_PLANNER_VERSION}.
            </strong>
            <p>
              Sem oculta nos dados da espécie, nem selvagem nem ovo nasce com uma. Cruzar não cria
              uma habilidade que o jogo não cadastrou.
            </p>
          </div>
        ) : !route.canEgg ? (
          <div className="egg-incompatible" role="status">
            <strong>Não dá para produzir {eggNames} na Creche.</strong>
            <p>
              A oculta cadastrada é {hiddenNames}. Para espécies assim, a fonte continua sendo o
              selvagem comum, com 1 em 100 de chance quando o encontro permite.
            </p>
          </div>
        ) : (
          <>
            <p className="egg-compatible" role="status">
              <strong>Ovo de {eggNames}</strong> · oculta: {hiddenNames} ·{' '}
              <strong>60% por ovo</strong> quando a mãe (ou o parceiro do Ditto) já tem a oculta.
            </p>
            <ol className="egg-route-steps">
              <li>
                <strong>Consiga a mãe com a oculta.</strong>{' '}
                {route.femaleHiddenFamily.length
                  ? `Serve fêmea de ${route.femaleHiddenFamily.map((entry) => entry.name).join(', ')} com a oculta. Selvagem comum tem 1 em 100 de vir com ela.`
                  : 'Nesta família, a rota prática é usar o parceiro com oculta junto do Ditto.'}
              </li>
              <li>
                <strong>Escolha o pai.</strong> Qualquer macho compatível pelos grupos{' '}
                {[...new Set(route.femaleFamily.flatMap((entry) => entry.groupLabels))].join(' / ')}
                , ou Ditto. O pai não precisa ter a oculta.
              </li>
              <li>
                <strong>Ou use Ditto.</strong>{' '}
                {anyHiddenExample
                  ? `${anyHiddenExample.name} com a oculta + Ditto também passa em 60% dos ovos, mesmo se for macho ou sem sexo.`
                  : 'O parceiro do Ditto precisa ter a oculta.'}
              </li>
            </ol>
            <div className="egg-links">
              {motherExample && partnerExample && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    onUsePair({
                      motherId: motherExample.id,
                      fatherId: partnerExample.id,
                      motherGender: 'female',
                      fatherGender: 'male',
                      motherHidden: true,
                      fatherHidden: false,
                    })
                  }
                >
                  Testar mãe {motherExample.name} + {partnerExample.name}
                </button>
              )}
              {anyHiddenExample && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    onUsePair({
                      motherId: anyHiddenExample.id,
                      fatherId: 132,
                      motherGender: anyHiddenExample.genders.includes('female')
                        ? 'female'
                        : anyHiddenExample.genders[0],
                      fatherGender: 'genderless',
                      motherHidden: true,
                      fatherHidden: false,
                    })
                  }
                >
                  Testar {anyHiddenExample.name} com oculta + Ditto
                </button>
              )}
            </div>
            <h3>Exemplos de pais compatíveis</h3>
            <p className="egg-note">
              {route.partners.length} espécies macho compatíveis fora da família. Alguns exemplos:
            </p>
            <ul className="egg-partner-list">
              {route.partners.slice(0, 24).map((entry) => (
                <li key={entry.id}>
                  <PokemonSprite id={entry.id} alt="" />
                  <span>{entry.name}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

export default function EggPlannerPage({ navigate, onPokemon, initialTarget, embedded = false }) {
  const [tab, setTab] = useState(initialTarget ? 'reverse' : 'pair');
  const [preset, setPreset] = useState(null);
  const [pairKey, setPairKey] = useState(0);
  const tabs = [
    { id: 'pair', label: 'Planejar casal', icon: Heart },
    { id: 'reverse', label: 'Buscar a oculta', icon: Sparkles },
  ];
  return (
    <section className="egg-page">
      {!embedded && (
        <div className="page-title">
          <div>
            <div className="eyebrow">CRECHE E HABILIDADE OCULTA</div>
            <h1>Planejador de ovos.</h1>
            <p>
              Monte o casal, veja o filhote e entenda a chance de Habilidade Oculta com as regras
              reais do jogo.
            </p>
          </div>
          <span className="reference-chip">
            <Egg size={14} /> Regras PUE {EGG_PLANNER_VERSION}
          </span>
        </div>
      )}
      <SectionTabs label="Funções do planejador de ovos" tabs={tabs} value={tab} onChange={setTab}>
        {tab === 'pair' ? (
          <PairPlanner
            key={pairKey}
            navigate={navigate}
            onPokemon={onPokemon}
            preset={preset}
            setPreset={setPreset}
          />
        ) : (
          <ReversePlanner
            initialTarget={initialTarget}
            onUsePair={(nextPreset) => {
              setPreset(nextPreset);
              setPairKey((value) => value + 1);
              setTab('pair');
            }}
          />
        )}
      </SectionTabs>
      <EggGroupsReference onPokemon={onPokemon} />
      <p className="egg-source">
        Dados e regras da Creche revalidados no PUE {EGG_PLANNER_VERSION} (Creche, Habilidade
        Oculta, talentos e espécies). A implementação interna de eclosão, golpes iniciais e habilidade comum permanece como referência histórica. O planejador só consulta: nada é alterado no seu save. Sem
        Destiny Knot, incenso, Método Masuda ou egg moves clássicos — esses itens e regras não fazem
        parte deste sistema no jogo.
      </p>
    </section>
  );
}
