import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Egg,
  Fish,
  IdCard,
  Search,
  Sparkles,
  Sprout,
  Swords,
} from 'lucide-react';
import PokemonSprite from './PokemonSprite.jsx';
import SaveStatusChip from './SaveStatusChip.jsx';
import { breedingCatalogue, EGG_GROUP_NAMES } from '../breeding.js';
import { daycareSpecies, daycareVersion } from '../pueDaycare.js';
import { FAIXA_LABELS, normalizeSearchText } from '../pueProgress.js';
import {
  removeTalentRank,
  talentBlock,
  talentEffect,
  talentPoints,
  talentTrees,
  treePoints,
} from '../pueJourneyTools.js';
import { canvasSpriteCandidates } from '../pokemonSprites.js';
import { BADGE_ART } from './badgeArt.js';
import { BADGE_GEM_ART } from '../data/badgeGemArt.js';
import { PUE_LOGO_PATH } from '../pueLogoMark.js';
import {
  currentTalentRanks,
  boxViews,
  daycareCompatibility,
  daycareView,
  discordCardText,
  shinyPersonal,
  saveTeamSlots,
  trainerCardData,
} from '../savePersonal.js';
import { sameTalentRanks } from '../saveTools.js';
import { convertPtNumbers, getStoredLang } from '../i18n.js';
import './SavePersonalPanel.css';

// Áreas pessoais do save importado. IVs/EVs e vontade/aversão (só a já
// revelada no jogo) aparecem apenas aqui e no simulador; o cartão do
// treinador, feito para compartilhar, não inclui esses dados.

const STAT_LABELS = [
  ['hp', 'HP'],
  ['atk', 'Ataque'],
  ['def', 'Defesa'],
  ['spa', 'Atq. Esp.'],
  ['spd', 'Def. Esp.'],
  ['spe', 'Velocidade'],
];

const formatPct = (value, digits = 1) =>
  value == null
    ? 'a informar'
    : `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: digits })}%`;

function NoSave({ navigate }) {
  return (
    <div className="save-progress-empty">
      <p>
        Esta tela usa o resumo do seu save importado. Importe o save em{' '}
        <strong>Personalizar treinador</strong> (100% local, nada sai do navegador) e volte aqui.
      </p>
      {navigate && (
        <button className="secondary-button" onClick={() => navigate('trainer/personalizar')}>
          Ir para Personalizar treinador
        </button>
      )}
    </div>
  );
}

function MemberCard({ member, origem, onPokemon, action }) {
  return (
    <article className="save-member">
      <header>
        {member.id ? (
          <button
            type="button"
            className="save-member-sprite"
            onClick={() => onPokemon?.(member.id)}
            aria-label={`Ver ${member.species} na Pokédex`}
          >
            <PokemonSprite
              id={member.id}
              alt={member.species}
              shiny={member.shiny}
              female={member.gender === 'female'}
            />
          </button>
        ) : (
          <span className="save-member-sprite" aria-hidden="true" />
        )}
        <div>
          <strong>
            <span translate="no">
              {member.nickname ? `${member.nickname} (${member.species})` : member.species}
            </span>
            {member.shiny ? ' ✨' : ''}
            {member.alfa ? ' · ALFA' : ''}
          </strong>
          <small>
            Nv. {member.level ?? 'a informar'}
            {member.nature ? ` · natureza ${member.nature}` : ' · natureza a informar'}
            {origem ? ` · na ${origem}` : ''}
            {member.gender
              ? ` · ${member.gender === 'female' ? 'fêmea' : member.gender === 'male' ? 'macho' : member.gender}`
              : ''}
          </small>
          <small>
            Habilidade: {member.ability ? member.ability.name : 'a informar'}
            {member.ability?.hidden ? ' (oculta)' : ''}
            {member.held ? ` · segurando ${member.held}` : ''}
            {member.ball ? ` · ${member.ball}` : ''}
          </small>
        </div>
      </header>
      <p className="save-member-moves">
        <span className="save-member-moves-label">Golpes</span>
        {member.moves.length ? (
          member.moves.map((move) => (
            <span key={move.id} className={`move-chip move-${move.category ?? 'unknown'}`}>
              {move.name}
              {move.category === 'status' && <em>status</em>}
            </span>
          ))
        ) : (
          <span>a informar</span>
        )}
      </p>
      {member.moves2?.length > 0 && (
        <p className="save-member-moves">
          <span className="save-member-moves-label">Kit 2</span>
          {member.moves2.map((move) => (
            <span key={move.id} className={`move-chip move-${move.category ?? 'unknown'}`}>
              {move.name}
            </span>
          ))}
        </p>
      )}
      <div className="save-member-stats" aria-label={`Atributos de ${member.species}`}>
        {STAT_LABELS.map(([key, label]) => (
          <span key={key}>
            <small>{label}</small>
            <strong>{member.stats ? member.stats[key] : 'a informar'}</strong>
            <em>
              IV {member.ivs[key] ?? '—'} · EV {member.evs[key] ?? '—'}
            </em>
          </span>
        ))}
      </div>
      <p className="save-member-meta">
        Soma de IVs {member.ivComplete ? `${member.ivTotal}/186` : 'a informar'} · EVs{' '}
        {member.evComplete ? `${member.evTotal}/510` : 'a informar'} · amizade{' '}
        {member.friend ?? 'a informar'}
        {member.hp != null && member.stats ? ` · HP atual ${member.hp}/${member.stats.hp}` : ''}
        {member.status ? ` · condição ${member.statusLabel}` : ''}
        {member.xp != null ? ` · XP ${member.xp}` : ''}
        {member.pp != null
          ? ` · PP ${member.pp.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}`
          : ''}
        {member.egg === true
          ? ` · ovo${member.eggSteps != null ? ` (${member.eggSteps} passos)` : ''}`
          : ''}
        {member.metZone
          ? ` · encontrado em ${member.metZone}${member.metLevel ? ` no Nv. ${member.metLevel}` : ''}`
          : ''}
      </p>
      {member.vontade && (member.vontade.vontade || member.vontade.aversao) && (
        <p className="save-member-meta">
          Vontade: <strong>{member.vontade.vontade ?? 'a informar'}</strong> · Aversão:{' '}
          <strong>{member.vontade.aversao ?? 'a informar'}</strong>{' '}
          <small>(já revelada no jogo)</small>
        </p>
      )}
      {member.warnings.map((warning) => (
        <p className="save-member-warning" key={warning}>
          <AlertTriangle size={13} /> {warning}
        </p>
      ))}
      {action}
    </article>
  );
}

export function MyTeam({ saveResumo = null, navigate, onPokemon }) {
  const members = useMemo(() => saveTeamSlots(saveResumo), [saveResumo]);
  const [boxOpen, setBoxOpen] = useState(false);
  const [boxLimit, setBoxLimit] = useState(12);
  const box = useMemo(
    () => (boxOpen ? boxViews(saveResumo, null, boxLimit) : []),
    [saveResumo, boxOpen, boxLimit],
  );
  if (!saveResumo) return <NoSave navigate={navigate} />;
  return (
    <div className="save-personal">
      <section aria-labelledby="my-team-title">
        <h3 id="my-team-title" className="save-progress-title">
          <Swords size={17} /> Minha equipe no simulador
        </h3>
        <p className="save-progress-note">
          Equipe real do resumo do save (PUE {saveResumo.pue_version ?? 'a informar'}), com nível,
          natureza, golpes, IVs e EVs. Os atributos finais são calculados pela wiki a partir da
          ficha da espécie; a habilidade é cruzada pelo <em>ability_slot</em>, porque o save não
          guarda o nome dela. Vontade/aversão só aparece quando o jogo já revelou. IVs/EVs ficam
          nesta área pessoal, no montador e no simulador — não vão para ficha pública nem para o
          cartão.
        </p>
        {members.length ? (
          <div className="save-member-grid">
            {members.map((member) => (
              <MemberCard
                key={`${member.species}-${member.index}`}
                member={member}
                onPokemon={onPokemon}
                action={
                  navigate && member.side ? (
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => navigate(`tools/compare?equipe=${member.index}`)}
                    >
                      <Swords size={15} /> Abrir {member.species} no simulador
                    </button>
                  ) : null
                }
              />
            ))}
          </div>
        ) : (
          <p className="save-progress-note">Equipe vazia no resumo importado.</p>
        )}
        {saveResumo.caixa?.length > 0 && (
          <details className="save-box" onToggle={(event) => setBoxOpen(event.currentTarget.open)}>
            <summary>Caixa do save ({saveResumo.caixa.length} Pokémon)</summary>
            {boxOpen && (
              <>
                <div className="save-member-grid">
                  {box.map((member) => (
                    <MemberCard
                      key={`${member.species}-${member.index}`}
                      member={member}
                      origem="caixa"
                      onPokemon={onPokemon}
                    />
                  ))}
                </div>
                {boxLimit < saveResumo.caixa.length && (
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setBoxLimit((limit) => limit + 12)}
                  >
                    Mostrar mais Pokémon da caixa
                  </button>
                )}
              </>
            )}
          </details>
        )}
        <p className="save-progress-note">
          No simulador, o seletor <strong>Minha equipe (save)</strong> troca entre os membros já com
          natureza, IVs, EVs, habilidade, amizade e HP atual preenchidos; o adversário você escolhe
          no lado B. Nada é enviado para servidor: o cenário é montado do resumo guardado neste
          navegador.
        </p>
      </section>
    </div>
  );
}

const SHINY_FILTERS = [
  ['all', 'Todos os alvos restantes'],
  ['pesca-exclusiva', 'Só exclusivas da pesca'],
  ['agua-exclusiva', 'Só exclusivas da água (nadadores)'],
  ['pesca', 'Com ponto de pesca'],
  ['nadadores', 'Com ponto de nadadores'],
  ['falta', 'Ainda não capturados'],
];

export function ShinyPersonal({ saveResumo = null, navigate, onPokemon }) {
  const data = useMemo(() => (saveResumo ? shinyPersonal(saveResumo) : null), [saveResumo]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [limit, setLimit] = useState(48);
  if (!saveResumo || !data) return <NoSave navigate={navigate} />;
  const query = normalizeSearchText(search);
  const visible = data.targets.filter((target) => {
    if (query && !normalizeSearchText(target.name).includes(query)) return false;
    if (filter === 'pesca-exclusiva') return target.exclusivaPesca;
    if (filter === 'agua-exclusiva') return target.exclusivaAgua;
    if (filter === 'pesca') return Boolean(target.pesca);
    if (filter === 'nadadores') return Boolean(target.nadadores);
    if (filter === 'falta') return target.status === 'falta';
    return true;
  });
  return (
    <div className="save-personal">
      <section aria-labelledby="shiny-personal-title">
        <h3 id="shiny-personal-title" className="save-progress-title">
          <Sparkles size={17} /> Caça Shiny personalizada
        </h3>
        <div className="save-personal-stats">
          <article>
            <strong>{data.owned.length}</strong>
            <span>shinies na equipe/caixa do resumo</span>
          </article>
          <article>
            <strong>1 / 4.096</strong>
            <span>chance shiny por Pokémon no PUE</span>
          </article>
          <article>
            <strong>{data.attempts50.toLocaleString('pt-BR')}</strong>
            <span>encontros da espécie para 50% de chance acumulada</span>
          </article>
          <article>
            <strong>{data.exclusivasPescaRestantes.length}</strong>
            <span>exclusivas da pesca ainda sem shiny</span>
          </article>
        </div>
        <p className="save-progress-note">
          Alvos restantes são todas as espécies sem shiny na equipe/caixa do resumo. A caixa inclui
          todos os Pokémon do arquivo; resumos antigos podem ter só 30, então reimporte se
          necessário. Melhores pontos vêm da pesca do PUE {data.versoes.pesca} e dos nadadores do
          PUE {data.versoes.nadadores} (254 registros/52 espécies). A chance do ponto é{' '}
          <strong>peso dentro da faixa</strong> (pesca) ou <strong>dentro da tabela</strong>{' '}
          (nadadores), não chance por minuto; a combinada com shiny multiplica esse peso por
          1/4.096, antes dos 7% de tesouro e do bônus de corrente da pesca (corrente ≥ 20 dá uma 2ª
          rolagem shiny).
        </p>

        <h4 className="save-personal-subtitle">Seus shinies</h4>
        {data.owned.length ? (
          <div className="save-member-grid">
            {data.owned.map((member, index) => (
              <MemberCard
                key={`${member.species}-${index}`}
                member={member}
                origem={member.origem}
                onPokemon={onPokemon}
              />
            ))}
          </div>
        ) : (
          <p className="save-progress-note">
            Nenhum shiny na equipe/caixa do resumo ainda — quando capturar um e reimportar o save,
            ele aparece aqui e a espécie sai dos alvos.
          </p>
        )}

        <h4 className="save-personal-subtitle">
          Exclusivas da pesca restantes ({data.exclusivasPescaRestantes.length})
        </h4>
        {data.exclusivasPescaRestantes.length ? (
          <ul className="save-shiny-rows">
            {data.exclusivasPescaRestantes.map((target) => (
              <li key={target.id}>
                {onPokemon ? (
                  <button
                    type="button"
                    onClick={() => onPokemon(target.id)}
                    aria-label={`Ver ${target.name}`}
                  >
                    <PokemonSprite id={target.id} alt={target.name} />
                  </button>
                ) : (
                  <PokemonSprite id={target.id} alt={target.name} />
                )}
                <div>
                  <strong>
                    <Fish size={14} /> {target.name}
                  </strong>{' '}
                  <SaveStatusChip status={target.status} />
                  <small>
                    Melhor ponto: {target.pesca.zona}, água {FAIXA_LABELS[target.pesca.faixa]} (
                    {target.pesca.varaMinima} ou melhor), Nv. {target.pesca.nivelMin}–
                    {target.pesca.nivelMax} · {formatPct(target.pesca.chanceNaFaixaPct)} dentro da
                    faixa · shiny ≈ {formatPct(target.pesca.shinyNaFaixaPct, 5)} por fisgada na
                    faixa
                  </small>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="save-progress-note">Todas as exclusivas da pesca já têm shiny no resumo.</p>
        )}

        <h4 className="save-personal-subtitle">Alvos restantes ({visible.length})</h4>
        <div className="save-personal-controls">
          <label className="tool-select">
            <span>
              <Search size={14} /> Buscar alvo
            </span>
            <input
              aria-label="Buscar alvo shiny"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setLimit(48);
              }}
              placeholder="Nome do Pokémon"
            />
          </label>
          <label className="tool-select">
            <span>Filtrar alvos</span>
            <select
              aria-label="Filtrar alvos shiny"
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value);
                setLimit(48);
              }}
            >
              {SHINY_FILTERS.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <ul className="save-shiny-rows">
          {visible.slice(0, limit).map((target) => (
            <li key={target.id}>
              {onPokemon ? (
                <button
                  type="button"
                  onClick={() => onPokemon(target.id)}
                  aria-label={`Ver ${target.name}`}
                >
                  <PokemonSprite id={target.id} alt={target.name} />
                </button>
              ) : (
                <PokemonSprite id={target.id} alt={target.name} />
              )}
              <div>
                <strong>{target.name}</strong> <SaveStatusChip status={target.status} />
                {target.exclusivaPesca && <span className="water-badge">só pescando</span>}
                {target.exclusivaAgua && <span className="water-badge">só na água</span>}
                <small>
                  {target.pesca
                    ? `Pesca: ${target.pesca.zona}, água ${FAIXA_LABELS[target.pesca.faixa]} (${target.pesca.varaMinima}+), Nv. ${target.pesca.nivelMin}–${target.pesca.nivelMax} · ${formatPct(target.pesca.chanceNaFaixaPct)} dentro da faixa`
                    : 'Pesca: sem registro no dataset'}
                  {' · '}
                  {target.nadadores
                    ? `Nadadores: ${target.nadadores.local}, Nv. ${target.nadadores.nivelMin}–${target.nadadores.nivelMax} · ${formatPct(target.nadadores.chanceNaTabelaPct)} dentro da tabela`
                    : 'Nadadores: sem registro no dataset'}
                </small>
              </div>
            </li>
          ))}
        </ul>
        {visible.length > limit && (
          <button type="button" className="secondary-button" onClick={() => setLimit(limit + 96)}>
            Mostrar mais alvos ({visible.length - limit} restantes)
          </button>
        )}
        <p className="save-progress-note">
          Sem ponto de pesca/nadadores no dataset, o alvo continua na lista: o encontro pode ser em
          terra, evento ou evolução — a wiki não inventa local. Ordenação: exclusivas da pesca,
          exclusivas da água, depois maior peso no melhor ponto.
        </p>
      </section>
    </div>
  );
}

export function DaycareTalents({ saveResumo = null, navigate, talentPlan }) {
  const daycare = useMemo(() => daycareView(saveResumo), [saveResumo]);
  const current = useMemo(() => currentTalentRanks(saveResumo), [saveResumo]);
  const [localRanks, setLocalRanks] = useState(null);
  const [localLevel, setLocalLevel] = useState('');
  const [treeName, setTreeName] = useState('Criador');
  const ranks = talentPlan?.ranks ?? localRanks;
  const setRanks = talentPlan?.setRanks ?? setLocalRanks;
  const level = talentPlan?.level ?? localLevel;
  const setLevel = talentPlan?.setLevel ?? setLocalLevel;
  const planned = ranks ?? current.ranks;
  const catalogueById = useMemo(
    () => new Map(breedingCatalogue.map((entry) => [entry.id, entry])),
    [],
  );
  const compatibility = useMemo(
    () => daycareCompatibility(daycare.mons, catalogueById),
    [daycare.mons, catalogueById],
  );
  if (!saveResumo) return <NoSave navigate={navigate} />;
  const tree = talentTrees[treeName];
  const spent = talentPoints(planned);
  const trainerLevel = Number(level);
  const validLevel = Number.isInteger(trainerLevel) && trainerLevel >= 1 && trainerLevel <= 50;
  const remaining = validLevel ? trainerLevel - spent : Number.POSITIVE_INFINITY;
  const eggSpecies =
    daycare.mons.length === 2
      ? daycare.mons.map((mon) => (mon.id ? daycareSpecies[mon.id] : null)).find(Boolean)
      : null;
  return (
    <div className="save-personal daycare-talents">
      <section className="daycare-talents-intro" aria-labelledby="daycare-talents-guide-title">
        <h3 id="daycare-talents-guide-title" className="save-progress-title">
          Como usar esta tela
        </h3>
        <p>
          Aqui você só <strong>consulta e planeja</strong>: nada é alterado no seu save nem no jogo.
          A Creche mostra quem foi importado do save; os Talentos servem para testar uma
          distribuição de pontos antes de decidir no jogo.
        </p>
        <ol className="daycare-talents-steps">
          <li>
            <strong>1. Confira a Creche</strong>
            <span>Veja se há um casal e se ele pode gerar ovo.</span>
          </li>
          <li>
            <strong>2. Entenda o resultado</strong>
            <span>Compatibilidade, grupos de ovo e espécie provável do filhote.</span>
          </li>
          <li>
            <strong>3. Planeje os Talentos</strong>
            <span>Use + e − para simular pontos; “Recomeçar do save” desfaz o plano.</span>
          </li>
        </ol>
      </section>

      <section aria-labelledby="daycare-title">
        <h3 id="daycare-title" className="save-progress-title">
          <Egg size={17} /> Creche
        </h3>
        <p className="save-progress-note daycare-section-intro">
          A Creche guarda até dois Pokémon. Um casal compatível (ou um Pokémon com Ditto) pode gerar
          um ovo; a espécie do filhote segue a família da mãe. Esta página lê apenas o resumo
          importado, então qualquer mudança feita no jogo aparece depois de reimportar o save.
        </p>
        {daycare.vazia ? (
          <div className="save-progress-note daycare-empty">
            <span className="daycare-empty-egg" aria-hidden="true">
              <Egg size={30} />
            </span>
            <div>
              <strong>Creche vazia no resumo importado.</strong>
              <p>
                Nenhum Pokémon, ovo ou tempo foi registrado. XP de criador no save:{' '}
                {daycare.breederExp ?? 'a informar'}.
              </p>
              <p>
                <strong>O que fazer:</strong> no jogo, deixe um casal compatível ou um Pokémon com
                Ditto na Creche, salve e reimporte o save em Personalizar treinador. Para testar
                combinações antes, abra o simulador de PokeCriação.
              </p>
              {navigate && (
                <>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => navigate('breeding')}
                  >
                    Testar um casal no PokeCriação
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => navigate('breeding/ovos')}
                  >
                    Planejar ovos e Habilidade Oculta
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            {daycare.mons.length ? (
              <div className="save-member-grid">
                {daycare.mons.map((member, index) => (
                  <MemberCard key={`${member.species}-${index}`} member={member} />
                ))}
              </div>
            ) : (
              <p className="save-progress-note">
                Há registro de creche no resumo, mas nenhum Pokémon reconhecível nele — quem está lá
                fica <strong>a informar</strong> (formato interno não documentado nos datasets).
              </p>
            )}
            {daycare.campos.length > 0 && (
              <p className="save-progress-note">
                Campos do registro:{' '}
                {daycare.campos.map(({ key, value }) => `${key}: ${value}`).join(' · ')}
              </p>
            )}
            {compatibility ? (
              <p
                className={`save-progress-note compatibility-banner ${compatibility.compativel ? 'is-compatible' : 'is-incompatible'}`}
                role="status"
              >
                Compatibilidade:{' '}
                <strong>{compatibility.compativel ? 'compatível' : 'não gera ovo'}</strong> —{' '}
                {compatibility.motivo}
                {compatibility.sharedGroups.length
                  ? ` Grupos em comum: ${compatibility.sharedGroups.map((group) => EGG_GROUP_NAMES[group] ?? group).join(', ')}.`
                  : ''}
                {eggSpecies
                  ? ` Espécie do ovo pela mãe no modelo da Creche (PUE ${daycareVersion}): ${eggSpecies.name}.`
                  : ''}
              </p>
            ) : (
              daycare.mons.length > 0 && (
                <p className="save-progress-note">
                  Compatibilidade: <strong>a informar</strong> (é preciso o casal completo com
                  espécie e sexo no resumo).
                </p>
              )
            )}
          </>
        )}
        <p className="save-progress-note">
          Regras conferidas no jogo (PUE 1.0.11): ovo só de casal compatível ou Ditto; filhote da
          família da mãe; 0,5–1 dia do jogo (mesma espécie) ou 0,75–1,25 (espécies
          diferentes/Ditto); ovo choca em 1.280 passos. O simulador de herança de IVs fica em{' '}
          <strong>PokeCriação</strong> e o casal/Habilidade Oculta no{' '}
          <strong>Planejador de ovos</strong>. Tempo até o ovo do casal atual: a informar — o resumo
          não guarda esse relógio de forma documentada.
        </p>
        <div className="daycare-next-step">
          <p>
            <strong>O que fazer agora:</strong>{' '}
            {compatibility?.compativel
              ? 'o casal pode gerar ovo. Continue jogando, confira a Creche no jogo e reimporte o save para atualizar esta tela.'
              : daycare.mons.length >= 2
                ? 'troque um dos Pokémon por um parceiro compatível ou por Ditto se a ideia for gerar ovo; depois salve e reimporte.'
                : 'adicione um segundo Pokémon compatível (ou Ditto) no jogo se a ideia for gerar ovo; depois salve e reimporte.'}
          </p>
          {navigate && (
            <>
              <button
                type="button"
                className="secondary-button"
                onClick={() => navigate('breeding')}
              >
                Simular herança no PokeCriação
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => navigate('breeding/ovos')}
              >
                Planejar ovos e Habilidade Oculta
              </button>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="talents-title">
        <h3 id="talents-title" className="save-progress-title">
          <Sprout size={17} /> Talentos do treinador
        </h3>
        <p className="save-progress-note daycare-section-intro">
          Talentos são bônus permanentes do treinador, divididos em três árvores. Cada árvore tem
          faixas que abrem com <strong>0, 5 e 15 pontos</strong> investidos nela e soma no máximo{' '}
          <strong>25 pontos</strong>. Use os botões <strong>+</strong> e <strong>−</strong> de cada
          cartão para montar um plano: a descrição mostra o efeito no nível escolhido. Isso é só uma
          simulação nesta página e não grava nada no jogo.
        </p>
        <div className="talent-summary" aria-label="Resumo dos pontos de talento">
          <span>
            <small>No save</small>
            <strong>{current.spentTotal} pontos gastos</strong>
          </span>
          {Object.entries(current.spentByTree).map(([name, points]) => (
            <span key={name}>
              <small>{name}</small>
              <strong>{points}/25</strong>
            </span>
          ))}
        </div>
        <p className="save-progress-note">
          Dataset de talentos da wiki: 29 talentos, extração do PUE 1.0.3. O nível de treinador não
          é campo do save (só XP bruto: {saveResumo.treinador?.trainer_exp ?? 'a informar'}), então
          o total disponível fica <strong>a informar</strong>. Se você souber seu nível, preencha
          abaixo para o planejador avisar quando passar do orçamento (1 ponto por nível, até 50).
          {current.unknown.length
            ? ` Talentos do save fora do dataset: ${current.unknown.join(', ')} (a informar).`
            : ''}
        </p>
        <div className="save-personal-controls">
          <label className="tool-select">
            <span>Seu nível de treinador (opcional)</span>
            <input
              aria-label="Nível de Treinador"
              type="number"
              min="1"
              max="50"
              step="1"
              value={level}
              placeholder="a informar"
              onChange={(event) => setLevel(event.target.value)}
            />
          </label>
          <label className="tool-select">
            <span>Árvore que você quer planejar</span>
            <select
              aria-label="Árvore de talentos"
              value={treeName}
              onChange={(event) => setTreeName(event.target.value)}
            >
              {Object.entries(talentTrees).map(([name, entries]) => (
                <option key={name} value={name}>
                  {name} · {treePoints(entries, planned)}/25
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="secondary-button"
            onClick={() =>
              talentPlan?.applySaveRanks ? talentPlan.applySaveRanks() : setRanks(null)
            }
          >
            Recomeçar do save
          </button>
          {talentPlan?.source === 'save' && talentPlan.manualRanks != null && (
            <button
              type="button"
              className="secondary-button"
              onClick={talentPlan.applyManualRanks}
            >
              Voltar ao plano manual
            </button>
          )}
        </div>
        {talentPlan?.source === 'manual' && (
          <p className="save-progress-note">Plano manual preservado; reimportar não o altera.</p>
        )}
        <p className="save-progress-note" role="status" aria-live="polite">
          <strong>Plano atual: {spent} pontos</strong>
          {validLevel
            ? remaining >= 0
              ? ` · ${remaining} disponíveis no nível ${trainerLevel}`
              : ` · excede o orçamento em ${-remaining} pontos`
            : ' · sem nível informado, não dá para conferir o total disponível'}
          {!sameTalentRanks(planned, current.ranks)
            ? ' · plano diferente do save; nada foi gravado no jogo'
            : ''}
        </p>
        <ul className="talent-planner-list">
          {tree.map((talent) => {
            const rank = planned[talent.id] || 0;
            const currentRank = current.ranks[talent.id] || 0;
            const block = talentBlock(talent, tree, planned, remaining);
            const reduced = removeTalentRank(talent, tree, planned);
            return (
              <li
                key={talent.id}
                className={`talent-planner-row tier-${talent.tier}${rank ? ' has-rank' : ''}`}
              >
                <div>
                  <strong>
                    {talent.name}
                    <em className="talent-tier">faixa {talent.tier}</em>
                  </strong>
                  <span>
                    Custa {talent.cost} {talent.cost === 1 ? 'ponto' : 'pontos'} por nível · máximo{' '}
                    {talent.max} {talent.max === 1 ? 'nível' : 'níveis'}
                    {currentRank
                      ? ` · hoje no save: ${currentRank}/${talent.max}`
                      : ' · hoje no save: 0'}
                  </span>
                  <span
                    className="talent-pips"
                    role="img"
                    aria-label={`Nível planejado ${rank} de ${talent.max}`}
                  >
                    {Array.from({ length: talent.max }, (_, pip) => (
                      <i key={pip} className={pip < rank ? 'is-on' : ''} />
                    ))}
                  </span>
                  <p>
                    <strong>{rank ? `Efeito no nível ${rank}:` : 'Ao ativar:'}</strong>{' '}
                    {talentEffect(talent, rank || 1)}
                  </p>
                  {block && <small>Para liberar: {block}</small>}
                </div>
                <div className="talent-planner-stepper">
                  <button
                    type="button"
                    className="secondary-button"
                    aria-label={`Remover nível de ${talent.name}`}
                    disabled={!reduced}
                    onClick={() => setRanks(reduced)}
                  >
                    −
                  </button>
                  <span aria-label={`Nível de ${talent.name}`}>
                    {rank}/{talent.max}
                  </span>
                  <button
                    type="button"
                    className="secondary-button"
                    aria-label={`Adicionar nível de ${talent.name}`}
                    disabled={Boolean(block)}
                    onClick={() => setRanks({ ...planned, [talent.id]: rank + 1 })}
                  >
                    +
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function loadImage(src) {
  return new Promise((resolve) => {
    const image = new Image();
    if (!src.startsWith('data:') && !src.startsWith(window.location.origin) && !src.startsWith('/'))
      image.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 2500);
    image.onload = () => {
      clearTimeout(timer);
      resolve(image);
    };
    image.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    image.src = src;
  });
}

// Sprite do cartão: só fontes com CORS (local + PokeAPI no GitHub), para o
// Pokémon aparecer e o PNG continuar exportável. Ver canvasSpriteCandidates.
async function loadCardSprite(mon) {
  for (const src of canvasSpriteCandidates(mon.id, { shiny: mon.shiny })) {
    const image = await loadImage(src);
    if (image) return image;
  }
  return null;
}

// Desenha a pedra preciosa da insígnia conquistada no cartão exportável:
// arte semi-realista (badgeGemArt.js) com um brilho fixo bonito varrendo as
// facetas (o cartão é estático, sem animação) e uma cintilação pontual.
// A faixa de luz é recortada pela silhueta num canvas temporário
// (source-atop), igual à máscara do selo da página.
function drawBadgeGem(context, image, x, y, size) {
  const scale = 3;
  const off = document.createElement('canvas');
  off.width = size * scale;
  off.height = size * scale;
  const offContext = off.getContext('2d');
  offContext.drawImage(image, 0, 0, off.width, off.height);
  offContext.globalCompositeOperation = 'source-atop';
  const band = offContext.createLinearGradient(0, 0, off.width, off.height * 0.55);
  band.addColorStop(0.3, 'rgba(255,255,255,0)');
  band.addColorStop(0.44, 'rgba(255,252,235,0.28)');
  band.addColorStop(0.52, 'rgba(255,252,240,0.55)');
  band.addColorStop(0.6, 'rgba(255,255,255,0.12)');
  band.addColorStop(0.72, 'rgba(255,255,255,0)');
  offContext.fillStyle = band;
  offContext.fillRect(0, 0, off.width, off.height);
  // Cintilação fixa de 4 pontas sobre uma faceta.
  const sx = off.width * 0.38;
  const sy = off.height * 0.3;
  const r = off.width * 0.13;
  offContext.fillStyle = 'rgba(255,255,245,0.9)';
  offContext.beginPath();
  offContext.moveTo(sx, sy - r);
  offContext.quadraticCurveTo(sx, sy, sx + r, sy);
  offContext.quadraticCurveTo(sx, sy, sx, sy + r);
  offContext.quadraticCurveTo(sx, sy, sx - r, sy);
  offContext.quadraticCurveTo(sx, sy, sx, sy - r);
  offContext.fill();
  context.save();
  context.shadowColor = 'rgba(0,0,0,0.35)';
  context.shadowBlur = 5;
  context.shadowOffsetY = 3;
  context.drawImage(off, x, y, size, size);
  context.restore();
}

// Desenha uma insígnia vetorial (badgeArt.js) no canvas: faltante só o
// contorno branco, sem cor e sem brilho — igual ao selo da página. O ramo
// colorido fica só como reserva se a arte da pedra não carregar.
function drawBadgeArt(context, id, x, y, size, won) {
  const parts = BADGE_ART[id] ?? BADGE_ART.boulder;
  context.save();
  context.translate(x, y);
  context.scale(size / 100, size / 100);
  context.lineJoin = 'round';
  context.lineCap = 'round';
  if (won) {
    context.shadowColor = 'rgba(0,0,0,0.35)';
    context.shadowBlur = 5;
    context.shadowOffsetY = 3;
  }
  for (const part of parts) {
    const path = new Path2D();
    if (part.r) {
      const matrix = new DOMMatrix().translate(50, 50).rotate(part.r).translate(-50, -50);
      path.addPath(new Path2D(part.d), matrix);
    } else {
      path.addPath(new Path2D(part.d));
    }
    if (!won) {
      context.fillStyle = part.noOutline ? 'rgba(255,255,255,0)' : 'rgba(255,255,255,0.4)';
      if (!part.line) context.fill(path);
      // Contorno branco com fio escuro por baixo, para ler no metal claro.
      context.strokeStyle = 'rgba(38,45,60,0.6)';
      context.lineWidth = part.noOutline ? 3.5 : 6;
      context.stroke(path);
      context.strokeStyle = part.noOutline ? 'rgba(255,255,255,0.8)' : '#ffffff';
      context.lineWidth = part.noOutline ? 1.8 : 3.2;
      context.stroke(path);
      continue;
    }
    if (!part.line) {
      if (part.g) {
        const gradient = context.createLinearGradient(0, 0, 35, 100);
        gradient.addColorStop(0, part.g[0]);
        gradient.addColorStop(0.55, part.g[1]);
        gradient.addColorStop(1, part.g[2]);
        context.fillStyle = gradient;
      } else {
        context.fillStyle = part.fill;
      }
      context.globalAlpha = part.o ?? 1;
      context.fill(path);
      context.globalAlpha = 1;
    }
    if (part.stroke) {
      context.strokeStyle = part.stroke;
      context.lineWidth = part.w ?? 2.5;
      context.globalAlpha = part.line ? (part.o ?? 1) : 1;
      context.stroke(path);
      context.globalAlpha = 1;
    }
    context.shadowColor = 'transparent';
    context.shadowBlur = 0;
    context.shadowOffsetY = 0;
  }
  context.restore();
}

// Marcação prensada no metal: silhueta da logo ORIGINAL do jogo + nome,
// gravados em relevo com a profundidade do metal semi-realista (luz embaixo,
// sombra funda em cima e um meio-tom no meio) num cantinho. O desenho é o
// mesmo de sempre — só o relevo ficou mais convincente.
function drawPressedMark(context, width) {
  const size = 62;
  const x = width - 44 - size;
  const y = 36;
  const path = new Path2D(PUE_LOGO_PATH);
  for (const [dx, dy, color] of [
    [0, 2.2, 'rgba(255,255,255,0.75)'],
    [0, 1.1, 'rgba(120,130,150,0.55)'],
    [0, 0, 'rgba(30,37,52,0.66)'],
    [0, -0.9, 'rgba(20,26,40,0.35)'],
  ]) {
    context.save();
    context.translate(x + dx, y + dy);
    context.scale(size / 100, size / 100);
    context.fillStyle = color;
    context.fill(path);
    context.restore();
  }
  // Detalhe gravado da Pokébola dentro da silhueta (faixa e botão).
  for (const [dy, color] of [
    [1.4, 'rgba(255,255,255,0.5)'],
    [0, 'rgba(38,45,60,0.45)'],
  ]) {
    context.save();
    context.translate(x, y + dy);
    context.scale(size / 100, size / 100);
    context.strokeStyle = color;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(50, 52, 27, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(23, 52);
    context.lineTo(77, 52);
    context.stroke();
    context.beginPath();
    context.arc(50, 52, 7.5, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }
  context.textAlign = 'right';
  context.font = 'bold 14px system-ui, sans-serif';
  try {
    context.letterSpacing = '2px';
  } catch {
    // letterSpacing nem sempre existe; o texto sai sem espaçamento extra.
  }
  context.fillStyle = 'rgba(255,255,255,0.75)';
  context.fillText('POKÉMON ULTIMATE EVOLVED', width - 36, y + size + 20.6);
  context.fillStyle = 'rgba(120,130,150,0.5)';
  context.fillText('POKÉMON ULTIMATE EVOLVED', width - 36, y + size + 19.4);
  context.fillStyle = 'rgba(30,37,52,0.62)';
  context.fillText('POKÉMON ULTIMATE EVOLVED', width - 36, y + size + 18.4);
  try {
    context.letterSpacing = '0px';
  } catch {
    // idem acima.
  }
  context.textAlign = 'left';
}

async function drawTrainerCard(canvas, card, { withSprites = true, lang = 'pt-BR' } = {}) {
  // O canvas exportado (PNG) fica fora do alcance do observador de idioma:
  // com lang 'en', os textos gravados na imagem saem em inglês.
  const en = lang === 'en';
  const pct = en
    ? (value) =>
        value == null
          ? 'to be provided'
          : `${Number(value).toLocaleString('en-US', { maximumFractionDigits: 1 })}%`
    : formatPct;
  const context = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  // Cartão de metal semi-realista (titânio renderizado, no nível das
  // insígnias-pedras): gradiente diagonal de luz, escovado fino horizontal,
  // iridescência fria, bordas chanfradas, faixa holográfica, parafusos e a
  // marcação prensada original no canto. Reflexo fixo bonito (exportável).
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#eef1f6');
  gradient.addColorStop(0.26, '#c9d0db');
  gradient.addColorStop(0.48, '#e6eaf0');
  gradient.addColorStop(0.72, '#aeb6c4');
  gradient.addColorStop(0.88, '#dde2ea');
  gradient.addColorStop(1, '#9aa3b3');
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  // Iridescência fria nos cantos.
  for (const [gx, gy, radius, color] of [
    [width * 0.88, -60, 520, 'rgba(126,232,250,0.26)'],
    [-40, height * 1.1, 420, 'rgba(210,145,255,0.15)'],
  ]) {
    const glow = context.createRadialGradient(gx, gy, 0, gx, gy, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
  }
  // Escovado fino horizontal do metal.
  for (let y = 0; y < height; y += 3) {
    context.fillStyle = 'rgba(255,255,255,0.05)';
    context.fillRect(0, y, width, 1);
    context.fillStyle = 'rgba(38,45,60,0.035)';
    context.fillRect(0, y + 1, width, 1);
  }
  // Reflexo diagonal fixo do metal (a página anima a varredura; aqui é foto).
  const sheen = context.createLinearGradient(0, 0, width, height);
  sheen.addColorStop(0.34, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.48, 'rgba(255,255,255,0.38)');
  sheen.addColorStop(0.56, 'rgba(255,252,235,0.22)');
  sheen.addColorStop(0.66, 'rgba(255,255,255,0)');
  context.fillStyle = sheen;
  context.fillRect(0, 0, width, height);
  // Bordas chanfradas: luz no topo/esquerda, sombra embaixo/direita.
  context.fillStyle = 'rgba(255,255,255,0.85)';
  context.fillRect(0, 0, width, 2);
  context.fillStyle = 'rgba(255,255,255,0.45)';
  context.fillRect(0, 0, 2, height);
  context.fillStyle = 'rgba(38,45,60,0.4)';
  context.fillRect(0, height - 2, width, 2);
  context.fillStyle = 'rgba(38,45,60,0.28)';
  context.fillRect(width - 2, 0, 2, height);
  // Faixa holográfica superior.
  const holo = context.createLinearGradient(0, 0, width, 0);
  holo.addColorStop(0, '#ffd23f');
  holo.addColorStop(0.35, '#7ee8fa');
  holo.addColorStop(0.65, '#d291ff');
  holo.addColorStop(1, '#ffd23f');
  context.fillStyle = holo;
  context.fillRect(0, 0, width, 8);
  // Moldura gravada e parafusos.
  context.strokeStyle = 'rgba(38,45,60,0.35)';
  context.lineWidth = 2;
  context.strokeRect(14, 14, width - 28, height - 28);
  context.strokeStyle = 'rgba(255,255,255,0.55)';
  context.lineWidth = 1;
  context.strokeRect(16.5, 16.5, width - 33, height - 33);
  for (const [cx, cy] of [
    [30, 30],
    [width - 30, 30],
    [30, height - 30],
    [width - 30, height - 30],
  ]) {
    const screw = context.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 8);
    screw.addColorStop(0, '#f4f6fa');
    screw.addColorStop(1, '#7c8595');
    context.fillStyle = screw;
    context.beginPath();
    context.arc(cx, cy, 7, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(38,45,60,0.5)';
    context.lineWidth = 1.6;
    context.beginPath();
    context.moveTo(cx - 4, cy + 4);
    context.lineTo(cx + 4, cy - 4);
    context.stroke();
  }
  drawPressedMark(context, width);
  // Texto gravado no metal: luz deslocada embaixo, cor por cima.
  const engraved = (text, x, y, maxWidth) => {
    const color = context.fillStyle;
    context.fillStyle = 'rgba(255,255,255,0.55)';
    context.fillText(text, x, y + 1.2, maxWidth);
    context.fillStyle = color;
    context.fillText(text, x, y, maxWidth);
  };
  context.fillStyle = '#8a5f06';
  context.font = 'bold 30px system-ui, sans-serif';
  engraved(en ? 'PokéAtlas · Trainer Card' : 'PokéAtlas · Cartão do treinador', 36, 54, width - 340);
  context.fillStyle = '#1d2432';
  context.font = 'bold 54px system-ui, sans-serif';
  engraved(card.nome, 36, 124, width - 72);
  context.font = '22px system-ui, sans-serif';
  context.fillStyle = '#3d4659';
  engraved(
    en
      ? `Rival ${card.rival ?? 'to be provided'} · Starter ${card.inicial ?? 'to be provided'} · ${card.tempo} of gameplay`
      : `Rival ${card.rival ?? 'a informar'} · Inicial ${card.inicial ?? 'a informar'} · ${card.tempo} de jogo`,
    36,
    164,
    width - 72,
  );
  engraved(
    en
      ? `Badges ${card.insigniasTotal}/${card.insignias.length} · Pokédex ${card.dexCapturados} caught (${pct(card.dexPercent)} of the ${card.dexBase} base) · ${card.dexVistos} seen`
      : `Insígnias ${card.insigniasTotal}/${card.insignias.length} · Pokédex ${card.dexCapturados} capturados (${formatPct(card.dexPercent)} da base de ${card.dexBase}) · ${card.dexVistos} vistos`,
    36,
    200,
    width - 72,
  );
  engraved(
    en
      ? `Requests ${card.pedidos.concluidos}/${card.pedidos.total} · Shinies ${card.shinies} · Saved on ${card.localizacao ?? 'to be provided'} · ${convertPtNumbers(card.dinheiro)}`
      : `Pedidos ${card.pedidos.concluidos}/${card.pedidos.total} · Shinies ${card.shinies} · Salvo em ${card.localizacao ?? 'a informar'} · ${card.dinheiro}`,
    36,
    236,
    width - 72,
  );
  // Insígnias na ordem do PUE: conquistada é a pedra preciosa com brilho
  // fixo, faltante só o contorno branco — igual ao selo da página.
  const gemImages = await Promise.all(
    card.insignias.map((badge) =>
      badge.conquistada ? loadImage(BADGE_GEM_ART[badge.id] ?? BADGE_GEM_ART.boulder) : null,
    ),
  );
  card.insignias.forEach((badge, index) => {
    const x = 34 + index * 56;
    if (badge.conquistada && gemImages[index]) {
      drawBadgeGem(context, gemImages[index], x, 250, 48);
    } else {
      drawBadgeArt(context, badge.id, x, 250, 48, badge.conquistada);
    }
    context.fillStyle = '#3d4659';
    context.font = '13px system-ui, sans-serif';
    context.textAlign = 'center';
    context.fillText(String(index + 1), x + 24, 316);
    context.textAlign = 'left';
  });
  context.fillStyle = '#1d2432';
  context.font = 'bold 24px system-ui, sans-serif';
  context.fillText(en ? 'Team' : 'Equipe', 36, 352);
  const team = card.equipe.slice(0, 6);
  const slotWidth = (width - 72) / Math.max(1, team.length);
  for (const [index, mon] of team.entries()) {
    const x = 36 + index * slotWidth;
    if (withSprites && mon.id) {
      const image = await loadCardSprite(mon);
      if (image) context.drawImage(image, x, 362, 72, 72);
    }
    context.fillStyle = '#1d2432';
    context.font = 'bold 19px system-ui, sans-serif';
    context.fillText(`${mon.species}${mon.shiny ? ' ✨' : ''}`, x, 458, slotWidth - 8);
    context.fillStyle = '#3d4659';
    context.font = '17px system-ui, sans-serif';
    context.fillText(en ? `Lv. ${mon.level}` : `Nv. ${mon.level}`, x, 482);
  }
  if (!team.length) {
    context.fillStyle = '#3d4659';
    context.font = '20px system-ui, sans-serif';
    context.fillText(en ? 'Team to be announced' : 'Equipe a informar', 36, 388);
  }
}

export function TrainerCard({ saveResumo = null, navigate }) {
  const card = useMemo(() => trainerCardData(saveResumo), [saveResumo]);
  const canvasRef = useRef(null);
  const [lang] = useState(() => getStoredLang());
  const [message, setMessage] = useState('');
  const [showText, setShowText] = useState(false);
  useEffect(() => {
    if (card && canvasRef.current) drawTrainerCard(canvasRef.current, card, { lang });
  }, [card, lang]);
  if (!saveResumo || !card) return <NoSave navigate={navigate} />;
  const text = discordCardText(saveResumo, lang);

  async function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const link = document.createElement('a');
      link.download = 'cartao-treinador.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      setMessage('Imagem baixada. Nada foi publicado automaticamente.');
    } catch {
      // Sprite remoto sem CORS pode travar a exportação: redesenha sem sprites.
      await drawTrainerCard(canvas, card, { withSprites: false, lang });
      const link = document.createElement('a');
      link.download = 'cartao-treinador.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      setMessage(
        'Imagem baixada sem sprites (o navegador bloqueou a exportação com imagens externas).',
      );
      drawTrainerCard(canvas, card, { lang });
    }
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Texto copiado — é só colar no Discord. Nada foi publicado automaticamente.');
    } catch {
      setShowText(true);
      setMessage('Não deu para copiar automaticamente; o texto está abaixo para copiar à mão.');
    }
  }

  return (
    <div className="save-personal">
      <section aria-labelledby="trainer-card-title">
        <h3 id="trainer-card-title" className="save-progress-title">
          <IdCard size={17} /> Cartão do treinador
        </h3>
        <p className="save-progress-note">
          Gerado localmente do resumo do save (PUE {card.pueVersion ?? 'a informar'}). Sem IVs, EVs
          ou vontade/aversão — é um cartão para compartilhar, e nada é publicado automaticamente:
          você baixa/copia e posta onde quiser.
        </p>
        <div className="trainer-card-metal">
          <canvas
            ref={canvasRef}
            className="trainer-card-canvas"
            width="880"
            height="500"
            role="img"
            aria-label={`Cartão de ${card.nome}: ${card.insigniasTotal} insígnias, ${card.dexCapturados} capturados, equipe ${card.equipe.map((mon) => `${mon.species} nível ${mon.level}`).join(', ')}`}
          />
        </div>
        <div className="save-personal-actions">
          <button type="button" className="primary-button" onClick={download}>
            <Download size={15} /> Baixar como imagem (PNG)
          </button>
          <button type="button" className="secondary-button" onClick={copyText}>
            <Copy size={15} /> Copiar texto para o Discord
          </button>
          <button
            type="button"
            className="text-button"
            onClick={() => setShowText((value) => !value)}
          >
            {showText ? 'Esconder texto' : 'Ver texto'}
          </button>
        </div>
        {message && (
          <p className="save-progress-note" role="status" aria-live="polite">
            <Check size={14} /> {message}
          </p>
        )}
        {showText && (
          <textarea
            className="trainer-card-text"
            aria-label={
              lang === 'en' ? 'Card text for Discord' : 'Texto do cartão para o Discord'
            }
            readOnly
            rows={6}
            value={text}
            onFocus={(event) => event.target.select()}
          />
        )}
        <p className="save-progress-note">
          Insígnias na ordem do PUE ({card.insignias.map((badge) => badge.nome_pt).join(' · ')}).
          Percentual da Pokédex sobre a base de {card.dexBase} números do PUE {card.dexVersao}.
        </p>
      </section>
    </div>
  );
}
