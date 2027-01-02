import { useMemo, useState } from 'react';
import { pokemon } from '../pokedex.js';
import { typeNames } from '../lib.js';
import PokemonSprite from '../components/PokemonSprite.jsx';
import raw from '../data/tier-ranking.json';
import { selectRanking, TIERS, validateRanking } from '../tierRanking.js';
import './TierRankingPage.css';
const data = validateRanking(raw);
const label = {
  availability: ['Disponibilidade', 'Availability'],
  easiness: ['Facilidade de obtenção', 'Ease of acquisition'],
  evolution: ['Evolução', 'Evolution'],
  offense: ['Ofensiva', 'Offense'],
  defense: ['Defensiva', 'Defense'],
  stats: ['Atributos', 'Stats'],
  coverage: ['Cobertura', 'Coverage'],
  abilities: ['Habilidades', 'Abilities'],
  typing: ['Tipagem', 'Typing'],
};
const labelsEn = {
  'Grande efeito confiável durante batalhas': 'Major reliable battle effect',
  'Benefício substancial de condição/matchup ou reação':
    'Substantial conditional, matchup or reactive benefit',
  'Benefício moderado condicionado': 'Moderate conditional benefit',
  'Benefício moderado de nicho/clima/equipe': 'Moderate niche, weather or team benefit',
  'Grande impacto condicionado ao repertório, estado ou situação':
    'Major impact conditioned on moves, state or situation',
  'Benefício moderado e previsível': 'Moderate predictable benefit',
  'Impacto substancial com ativação rara ou contrapartida':
    'Substantial impact with rare activation or trade-off',
  'Benefício pequeno ou informacional': 'Small or informational benefit',
  'Efeito de combate confiável com impacto substancial':
    'Reliable battle effect with substantial impact',
  'Sem benefício de combate demonstrado ou desvantagem':
    'No demonstrated battle benefit or a drawback',
  'Sem evidência específica suficiente; não pontuar': 'Insufficient specific evidence; no score',
  'Efeito excepcional, amplo e consistente': 'Exceptional, broad and consistent effect',
  'Transformação poderosa com condição verificável':
    'Powerful transformation with verifiable condition',
  'Efeito em arena_advanced/habilidades.gd': 'Effect in arena_advanced/habilidades.gd',
  'Descrição específica PUE, data/pue_habilidades.json':
    'PUE-specific description, data/pue_habilidades.json',
  'Efeito não confirmado no PUE': 'Effect not confirmed in PUE',
};
const abilityName = (id) =>
  id
    .split('_')
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
function AbilityEvidence({ rank, table, en }) {
  const t = (pt, eng) => (en ? eng : pt);
  return (
    <div className="tier-ability-evidence">
      <strong>{t('Habilidades listadas', 'Listed abilities')}</strong>
      <p>
        {t(
          'A melhor nota documentada é usada. Lista normal/oculta da ficha não prova obtenibilidade.',
          'The best documented score is used. Listed normal/hidden abilities do not prove availability.',
        )}
      </p>
      <ul>
        {rank.abilityOptions.map((id) => {
          const a = table[id],
            chosen = id === rank.bestAbility;
          return (
            <li key={id}>
              <strong>
                {abilityName(id)}
                {chosen ? ' · ' + t('selecionada', 'selected') : ''}
              </strong>
              {chosen && (
                <span>
                  {' '}
                  ·{' '}
                  {rank.bestIsHidden
                    ? t('Oculta listada', 'Listed hidden')
                    : t('Normal listada', 'Listed normal')}
                </span>
              )}
              <p>
                {a.points === null
                  ? t('Sem evidência suficiente · não pontuada', 'Insufficient evidence · unscored')
                  : t('Impacto', 'Impact') +
                    ' ' +
                    a.impact +
                    '/5 × ' +
                    t('Confiabilidade', 'Reliability') +
                    ' ' +
                    a.reliability +
                    '/3 = ' +
                    a.points +
                    '/15'}
              </p>
              <p>{en ? (labelsEn[a.reason] ?? a.reason) : a.reason}</p>
              <small>
                {t('Fonte', 'Source')}: {en ? (labelsEn[a.source] ?? a.source) : a.source}
                {a.advancedLines.length
                  ? ' · ' + t('linhas', 'lines') + ' ' + a.advancedLines.join(', ')
                  : ''}
              </small>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
export default function TierRankingPage({ lang = 'pt-BR', onPokemon }) {
  const en = lang === 'en',
    t = (pt, enText) => (en ? enText : pt);
  const [view, setView] = useState('journey'),
    [search, setSearch] = useState(''),
    [type, setType] = useState(''),
    [tier, setTier] = useState(''),
    [status, setStatus] = useState('scored'),
    [limit, setLimit] = useState(60);
  const section = data[view],
    isStrength = view === 'strength',
    rows = useMemo(
      () => selectRanking({ data, view, pokemon, search, type, tier, status }),
      [view, search, type, tier, status],
    );
  const change = (next) => {
    setView(next);
    setTier('');
    setStatus('scored');
    setLimit(60);
  };
  const fmt = (n) =>
    Number(n).toLocaleString(en ? 'en-US' : 'pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const groups = ['excluded', 'partial'].includes(status)
    ? [[status === 'partial' ? 'partial' : null, rows.slice(0, limit)]]
    : [
        ...TIERS.map((x) => [x, rows.slice(0, limit).filter((p) => p.rank?.tier === x)]),
        ['partial', rows.slice(0, limit).filter((p) => p.rank?.status === 'partial')],
        [null, rows.slice(0, limit).filter((p) => !p.rank)],
      ];
  return (
    <section className="tier-ranking" translate="no" aria-label={t('Tier List', 'Tier List')}>
      <header className="tier-hero">
        <p className="tier-eyebrow">POKÉATLAS · PUE {data.gameVersion}</p>
        <h1>Tier List</h1>
        <p>
          {t(
            'Ranking pelos dados do jogo, não uma simulação ou garantia de vitória.',
            'Ranking based on game data, not a simulation or a guarantee of victory.',
          )}
        </p>
        <span className="tier-note">
          {t(
            'Prévia · amostra ' + data.sourceVersion + ' recalculada em ' + data.gameVersion,
            'Preview · ' + data.sourceVersion + ' sample recalculated in ' + data.gameVersion,
          )}
        </span>
      </header>
      <div className="tier-tabs" role="group" aria-label={t('Visão do ranking', 'Ranking view')}>
        <button aria-pressed={view === 'journey'} onClick={() => change('journey')}>
          {t('Utilidade na jornada', 'Journey usefulness')}
        </button>
        <button aria-pressed={view === 'strength'} onClick={() => change('strength')}>
          {t('Força bruta', 'Raw strength')}
        </button>
      </div>
      <div className="tier-panel">
        <h2>{t('Metodologia', 'Methodology')}</h2>
        <p>
          {isStrength
            ? t(
                'Força: 296 notas completas /100 com a melhor habilidade documentada (impacto 0–5 × confiabilidade 0–3, até 15 pontos). Wimpod permanece parcial /85, fora dos tiers.',
                'Strength: 296 complete scores /100 using the best documented ability (impact 0–5 × reliability 0–3, up to 15 points). Wimpod remains partial /85, outside tiers.',
              )
            : t(
                'Cinco componentes somam até 100 pontos. A amostra usa os oito ginásios e os golpes por nível disponíveis no momento estimado.',
                'Five components total up to 100 points. The sample uses the eight gyms and level-up moves available at the estimated stage.',
              )}
        </p>
        <ul className="tier-weights">
          {Object.entries(section.weights).map(([key, max]) => (
            <li key={key}>
              <strong>{label[key][en ? 1 : 0]}</strong>
              <span>{max} pts</span>
            </li>
          ))}
        </ul>
        <details>
          <summary>{t('Limites e critérios de exclusão', 'Limits and exclusion criteria')}</summary>
          <p>
            {isStrength
              ? t(
                  'Atributos por percentis; cobertura de golpes de nível, evolução, TM e tutor elegíveis, sem golpes de ovo confirmados; tipagem ofensiva e defensiva. Compatibilidade não prova obtenção.',
                  'Stats by percentiles; coverage from eligible level-up, evolution, TM and tutor moves, without confirmed egg moves; offensive and defensive typing. Compatibility does not prove acquisition.',
                )
              : t(
                  'Estágios de acesso estimados; evolução simples por nível e ofensiva por potência, precisão, STAB, efetividade e razão ataque/defesa. Defesa usa resistência de tipo e bulk, não os golpes dos adversários. Exclui efeitos de habilidade e métodos condicionais.',
                  'Estimated access stages; simple level evolution and offense by power, accuracy, STAB, effectiveness and attack/defense ratio. Defense uses type resistance and bulk, not opposing moves. Ability effects and conditional methods are excluded.',
                )}
          </p>
          {isStrength && (
            <p>
              {t(
                '145 de 150 habilidades têm evidência específica em arquivos do PUE. A maior nota documentada entre habilidades normais e oculta listadas é usada; isso não prova obtenibilidade nem frequência real de ativação. Seis Pokémon classificados têm alternativa não comprovada, e a nota pode mudar quando houver evidência. A distribuição usa somente as 296 notas completas.',
                '145 of 150 abilities have specific evidence in PUE files. The highest documented score among listed normal and hidden abilities is used; this does not prove availability or actual activation frequency. Six ranked Pokémon have an unconfirmed alternative and scores may change with evidence. The distribution uses only the 296 complete scores.',
              )}
            </p>
          )}
          <p>
            {t(
              'Ausência da amostra não comprova indisponibilidade. Formas alternativas não têm nota própria. Os cortes são percentis relativos à coorte de cada visão; filtros não recalculam os tiers.',
              'Absence from the sample does not prove unavailability. Alternate forms have no separate rating. Thresholds are percentiles relative to the cohort of each view; filters do not recalculate tiers.',
            )}
          </p>
          <p>
            {t(
              'Arquivos de pontuação das extrações 1.4.0b e 1.4.0c conferidos, sem mudança nos dados utilizados.',
              'Scoring input files from 1.4.0b and 1.4.0c were checked and are unchanged.',
            )}
          </p>
        </details>
      </div>
      <div className="tier-panel tier-filters">
        <label>
          {t('Buscar Pokémon', 'Search Pokémon')}
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(60);
            }}
            placeholder={t('Nome ou número', 'Name or number')}
          />
        </label>
        <label>
          {t('Tipo', 'Type')}
          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setLimit(60);
            }}
          >
            <option value="">{t('Todos', 'All')}</option>
            {Object.entries(typeNames).map(([key, pt]) => (
              <option key={key} value={key}>
                {en ? key : pt}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tier
          <select
            value={tier}
            disabled={['excluded', 'partial'].includes(status)}
            onChange={(e) => {
              setTier(e.target.value);
              setLimit(60);
            }}
          >
            <option value="">{t('Todos', 'All')}</option>
            {TIERS.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          {t('Estado dos dados', 'Data status')}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setTier('');
              setLimit(60);
            }}
          >
            <option value="scored">
              {isStrength
                ? t(
                    'Notas disponíveis (completas e parcial)',
                    'Available scores (complete and partial)',
                  )
                : t('Classificados na amostra', 'Classified in sample')}
            </option>
            {isStrength && (
              <>
                <option value="classified">{t('Classificados /100', 'Ranked /100')}</option>
                <option value="partial">
                  {t('Parcial /85 · sem tier', 'Partial /85 · no tier')}
                </option>
              </>
            )}
            <option value="excluded">
              {t('Sem nota nesta amostra', 'Not scored in this sample')}
            </option>
            <option value="all">{t('Todos da Pokédex', 'All in Pokédex')}</option>
          </select>
        </label>
      </div>
      <p role="status">
        {isStrength ? (
          t('296 completas · 1 parcial · 297 na coorte', '296 complete · 1 partial · 297 in cohort')
        ) : (
          <>
            {section.rows.length} / {section.expectedCount}{' '}
            {t('notas calculadas na coorte', 'calculated cohort scores')}
          </>
        )}{' '}
        · {rows.length} {t('resultados', 'results')}
      </p>
      {groups
        .filter(([, items]) => items.length)
        .map(([group, items]) => (
          <section className="tier-row" key={group ?? 'no-tier'}>
            <h2>
              {group === 'partial'
                ? t('Parcial · sem tier', 'Partial · no tier')
                : group || t('Sem classificação', 'Unclassified')}
            </h2>
            <div className="tier-grid">
              {items.map((p) => (
                <article className="tier-card" key={p.id}>
                  <PokemonSprite id={p.id} loading="lazy" alt="" fallback={<span>#{p.id}</span>} />
                  <div>
                    <button className="tier-pokemon" onClick={() => onPokemon?.(p.id)}>
                      {p.name}
                    </button>
                    <small>
                      #{p.id} · {p.types.map((x) => (en ? x : (typeNames[x] ?? x))).join(' / ')}
                    </small>
                    <strong>
                      {p.rank
                        ? fmt(p.rank.score) + ' / ' + (p.rank.scoreMax ?? section.maxScore)
                        : t('Sem nota', 'No score')}
                    </strong>
                    {isStrength && p.rank?.status === 'partial' && (
                      <small>
                        {t(
                          'Habilidade sem evidência suficiente; sem tier.',
                          'Ability evidence insufficient; no tier.',
                        )}
                      </small>
                    )}
                    {isStrength &&
                      p.rank?.status === 'scored' &&
                      p.rank.unconfirmedOptions.length > 0 && (
                        <small>{t('Alternativa não comprovada', 'Unconfirmed alternative')}</small>
                      )}
                    <details>
                      <summary>{t('Evidência da nota', 'Score evidence')}</summary>
                      {p.rank?.components ? (
                        <ul>
                          {Object.entries(p.rank.components).map(([key, val]) => (
                            <li key={key}>
                              {label[key][en ? 1 : 0]}: {fmt(val)} / {section.weights[key]}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p>
                          {p.rank
                            ? t(
                                'Nota total preservada; componentes individuais não disponíveis no checkpoint.',
                                'Preserved total; individual components unavailable in checkpoint.',
                              )
                            : t(
                                'Não classificado: dados insuficientes ou fora da coorte.',
                                'Unclassified: insufficient data or outside the cohort.',
                              )}
                        </p>
                      )}
                      {isStrength && p.rank && (
                        <AbilityEvidence rank={p.rank} table={section.abilityTable} en={en} />
                      )}
                    </details>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      {!rows.length && <p>{t('Nenhum Pokémon encontrado.', 'No Pokémon found.')}</p>}
      {rows.length > limit && (
        <button className="secondary-button" onClick={() => setLimit((x) => x + 60)}>
          {t('Mostrar mais', 'Show more')}
        </button>
      )}
    </section>
  );
}
