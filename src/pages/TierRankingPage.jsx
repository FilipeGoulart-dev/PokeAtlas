import { useMemo, useState } from 'react';
import { pokemon } from '../pokedex.js';
import { typeNames } from '../lib.js';
import PokemonSprite from '../components/PokemonSprite.jsx';
import raw from '../data/tier-ranking.json';
import { selectRanking, TIERS, validateRanking, rankingCounts } from '../tierRanking.js';
import './TierRankingPage.css';
const data = validateRanking(raw, pokemon);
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
              <p>{en ? (a.reasonEn ?? labelsEn[a.reason] ?? a.reason) : a.reason}</p>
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
    counts = rankingCounts(section),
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
  const noScoreText = (reason) =>
    ({
      'reference-only': t(
        'Ficha nacional de referência; sem nota PUE.',
        'National reference entry; no PUE rating.',
      ),
      'no-obtainment-evidence': t(
        'Sem obtenção documentada para a jornada.',
        'No documented acquisition for the journey.',
      ),
      'stage-unknown': t(
        'Acesso documentado, estágio da campanha não definido.',
        'Documented access; campaign stage not established.',
      ),
      'post-game': t(
        'Após os oito ginásios / pós-campanha.',
        'After the eight gyms / post-campaign.',
      ),
    })[reason] ??
    t('Dados insuficientes ou fora da coorte.', 'Insufficient data or outside cohort.');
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
          {t('Dados do jogo · PUE ' + data.gameVersion, 'Game data · PUE ' + data.gameVersion)}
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
                'Força teórica apenas de Pokémon com obtenção documentada no PUE: atributos, cobertura, tipagem e melhor habilidade documentada (impacto 0–5 × confiabilidade 0–3, até 15 pontos). A pontuação não comprova combinação legal nem vitória. Notas parciais /85 ficam fora dos tiers.',
                'Theoretical strength of Pokémon with documented acquisition in PUE: stats, coverage, typing and best documented ability (impact 0–5 × reliability 0–3, up to 15 points). The score does not prove a legal combination or victory. Partial /85 scores are outside tiers.',
              )
            : t(
                'Cinco componentes somam até 100 pontos. A jornada considera os oito ginásios, Liga e Liga repetível após a campanha, com golpes por nível e acesso documentado. Sem estágio estimado, a espécie permanece sem nota.',
                'Five components total up to 100 points. Journey covers the eight gyms, League and repeat League after the campaign, using level-up moves and documented access. Species without an estimated stage remain unscored.',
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
                  'Estágios de acesso estimados a partir de rotas documentadas; ofensiva por potência, precisão, STAB, efetividade e razão ataque/defesa. Defesa usa resistência de tipo e bulk, não os golpes dos adversários. Efeitos de habilidade e etapas não confirmadas ficam fora do cálculo.',
                  'Estimated access stages from documented routes; offense by power, accuracy, STAB, effectiveness and attack/defense ratio. Defense uses type resistance and bulk, not opposing moves. Ability effects and unconfirmed access stages are excluded from scoring.',
                )}
          </p>
          {isStrength && (
            <p>
              {t(
                `${counts.documentedAbilities} de ${counts.abilities} habilidades têm evidência específica em arquivos do PUE. A maior nota documentada entre habilidades normais e oculta listadas é usada; isso não prova obtenibilidade nem frequência real de ativação. ${counts.alternativesUnknown} Pokémon classificados têm alternativa não comprovada; a distribuição usa apenas as ${counts.complete} notas completas.`,
                `${counts.documentedAbilities} of ${counts.abilities} abilities have specific evidence in PUE files. The highest documented score among listed normal and hidden abilities is used; this does not prove availability or actual activation frequency. ${counts.alternativesUnknown} ranked Pokémon have an unconfirmed alternative; distribution uses only the ${counts.complete} complete scores.`,
              )}
            </p>
          )}
          <p>
            {t(
              'Somente espécies com obtenção documentada entram em ambos os rankings. As demais continuam na Pokédex. Os atributos usam o catálogo PUE como referência fixa; os cortes são relativos à coorte obtível com notas. Formas alternativas não têm nota própria.',
              'Both rankings include only species with documented acquisition. Others remain in the Pokédex. Stats use the PUE catalogue as a fixed reference; thresholds are relative to the obtainable scored cohort. Alternate forms have no separate rating.',
            )}
          </p>
          <p>
            {t(
              'Os níveis e estágios de acesso são critérios do modelo, não garantias de viagem ou batalha.',
              'Access stages and levels are model criteria, not guarantees of travel or battle.',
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
                : t('Classificados na jornada', 'Ranked in journey')}
            </option>
            {isStrength && (
              <>
                <option value="classified">{t('Classificados /100', 'Ranked /100')}</option>
                <option value="partial">
                  {t('Parcial /85 · sem tier', 'Partial /85 · no tier')}
                </option>
              </>
            )}
            <option value="excluded">{t('Sem nota', 'Not scored')}</option>
            <option value="all">{t('Todos os obtíveis', 'All obtainable')}</option>
          </select>
        </label>
      </div>
      <p role="status">
        {isStrength ? (
          t(
            `${counts.complete} completas · ${counts.partial} parciais · ${counts.total} na coorte`,
            `${counts.complete} complete · ${counts.partial} partial · ${counts.total} in cohort`,
          )
        ) : (
          <>
            {section.rows.length} / {section.expectedCount}{' '}
            {t('notas calculadas na coorte', 'calculated cohort scores')}
          </>
        )}{' '}
        · {data.obtainableIds.length - counts.total} {t('sem nota', 'not scored')} · {rows.length}{' '}
        {t('resultados', 'results')}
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
                    {!p.rank && <small>{noScoreText(p.unscoredReason)}</small>}
                    {!isStrength && p.rank && Number.isInteger(p.rank.estimatedStage) && (
                      <small>
                        {t('Estágio estimado', 'Estimated stage')}: {p.rank.estimatedStage}
                      </small>
                    )}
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
                      {data.obtainabilityEvidence?.[p.id] && (
                        <p>
                          {t('Evidência de obtenção', 'Acquisition evidence')}:{' '}
                          {data.obtainabilityEvidence[p.id][en?'en':'pt']}
                          {' · '}{data.obtainabilityEvidence[p.id].source}
                        </p>
                      )}
                      {!isStrength && p.rank?.assessment && p.rank.assessment!=='gyms' && (
                        <p>{p.rank.assessment==='league-first'?t('Comparação com a Liga inicial documentada.','Comparison with the documented first League.'):t('Comparação com a Liga repetível documentada.','Comparison with the documented repeat League.')}</p>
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
