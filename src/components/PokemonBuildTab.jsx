import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Dumbbell, Leaf, RotateCcw, Swords } from 'lucide-react';
import { SuggestedMovesTabs } from './BuildSummary.jsx';
import {
  NATURES,
  STAT_KEYS,
  STAT_LABELS,
  STAT_SHORT,
  calcStat,
  natureInfo,
  natureProfile,
  perfectNatureId,
  recommendBuild,
  suggestMoveSets,
} from '../teamBuilder.js';
import { suggestionMoves } from '../pueLearnsets.js';
import { moveCatalogue } from '../moveCatalogue.js';

const clamp = (value, min, max) => {
  const n = Number.parseInt(value, 10);
  if (Number.isNaN(n)) return min;
  return Math.min(max, Math.max(min, n));
};

/**
 * Aba "Melhor build" da ficha: simulador de naturezas e atributos do PUE.
 * Começa na natureza ideal do jogo (perfect_nature de stat_calc.gd) e deixa
 * trocar natureza, nível, IVs e EVs vendo os atributos finais ao vivo, com a
 * fórmula oficial. Os golpes sugeridos (abas 1 e 2) seguem o perfil
 * físico/especial da natureza escolhida. Sem simulador de dano.
 */
export default function PokemonBuildTab({ p, onOpenTeam }) {
  const base = useMemo(() => recommendBuild(p), [p]);
  const idealId = useMemo(() => perfectNatureId(p.stats), [p]);
  const [natureId, setNatureId] = useState(idealId);
  const [level, setLevel] = useState(50);
  const [ivs, setIvs] = useState(() => Object.fromEntries(STAT_KEYS.map((k) => [k, 31])));
  const [evs, setEvs] = useState(base.evs);

  useEffect(() => {
    setNatureId(idealId);
    setEvs(base.evs);
    setIvs(Object.fromEntries(STAT_KEYS.map((k) => [k, 31])));
    setLevel(50);
  }, [p.id, idealId, base]);

  const nature = natureInfo(natureId);
  const profile = natureProfile(natureId);
  const moveData = useMemo(() => suggestionMoves(p.id, moveCatalogue), [p]);
  const allMoves = moveData.moves;
  const { primary, alternate } = useMemo(
    () => suggestMoveSets(p, base, allMoves, profile),
    [p, base, allMoves, profile],
  );
  const evTotal = STAT_KEYS.reduce((sum, k) => sum + (evs[k] || 0), 0);
  const isIdeal = natureId === idealId;

  return (
    <section className="build-summary" aria-label={`Build recomendada para ${p.name}`}>
      {moveData.source === 'reference' && moveData.reference && (
        <p className="fine-print">
          Build de referência · golpes de {moveData.reference} (PokeAPI). As regras e a
          disponibilidade no PUE podem variar.
        </p>
      )}
      <div className="build-headline">
        <span className="build-role">
          <Swords size={14} /> {base.role.label}
        </span>
        <span className="build-nature" title={nature.effect}>
          <Leaf size={14} /> {nature.name}
          <small>{nature.effect}</small>
        </span>
        <span className="build-focus">
          <Dumbbell size={14} /> EVs sugeridos:{' '}
          {STAT_KEYS.filter((k) => base.evs[k])
            .map((k) => `${base.evs[k]} ${STAT_SHORT[k]}`)
            .join(' / ')}
        </span>
      </div>
      <p className="build-role-summary">{base.role.summary}</p>

      <div className="nature-sim-controls">
        <label className="nature-sim-field">
          <span>Natureza</span>
          <select
            value={natureId}
            onChange={(e) => setNatureId(e.target.value)}
            aria-label="Natureza do simulador"
          >
            {Object.entries(NATURES).map(([id, n]) => (
              <option key={id} value={id}>
                {n.name}
                {n.up ? ` (+${STAT_LABELS[n.up]}, −${STAT_LABELS[n.down]})` : ' (neutra)'}
                {id === idealId ? ' ★' : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="nature-sim-field nature-sim-level">
          <span>Nível</span>
          <input
            type="number"
            min="1"
            max="100"
            value={level}
            onChange={(e) => setLevel(clamp(e.target.value, 1, 100))}
            aria-label="Nível do simulador"
          />
        </label>
        {!isIdeal && (
          <button type="button" className="text-button" onClick={() => setNatureId(idealId)}>
            <RotateCcw size={14} /> Voltar à natureza ideal ({NATURES[idealId].name})
          </button>
        )}
      </div>
      <p className="fine-print" role="note">
        {isIdeal
          ? 'Natureza ideal no PUE (regra do jogo): é a que o jogo aplica aos espécimes de resgate — sobe o melhor atributo ofensivo (ou a Velocidade, se ela for maior que os dois ataques) e reduz o ataque não usado.'
          : `Natureza personalizada. A ideal do PUE para ${p.name} é ${NATURES[idealId].name} (regra do jogo).`}
      </p>

      <table className="build-stats nature-sim-stats">
        <thead>
          <tr>
            <th>Atributo</th>
            <th>Base</th>
            <th>IV</th>
            <th>EV</th>
            <th>Nv. {level}</th>
          </tr>
        </thead>
        <tbody>
          {STAT_KEYS.map((key) => {
            const up = nature.up === key;
            const down = nature.down === key;
            return (
              <tr key={key} className={evs[key] >= 128 ? 'is-focus' : ''}>
                <th scope="row">
                  {STAT_LABELS[key]}
                  {up && (
                    <span className="nature-up" title="Natureza aumenta 10%">
                      ▲
                    </span>
                  )}
                  {down && (
                    <span className="nature-down" title="Natureza reduz 10%">
                      ▼
                    </span>
                  )}
                </th>
                <td>{p.stats[key]}</td>
                <td>
                  <input
                    className="nature-sim-input"
                    type="number"
                    min="0"
                    max="31"
                    value={ivs[key]}
                    aria-label={`IV de ${STAT_LABELS[key]}`}
                    onChange={(e) =>
                      setIvs((prev) => ({ ...prev, [key]: clamp(e.target.value, 0, 31) }))
                    }
                  />
                </td>
                <td>
                  <input
                    className="nature-sim-input"
                    type="number"
                    min="0"
                    max="252"
                    step="4"
                    value={evs[key]}
                    aria-label={`EV de ${STAT_LABELS[key]}`}
                    onChange={(e) =>
                      setEvs((prev) => ({ ...prev, [key]: clamp(e.target.value, 0, 252) }))
                    }
                  />
                </td>
                <td>
                  <strong>
                    {calcStat(key, p.stats[key], {
                      level,
                      iv: ivs[key],
                      ev: evs[key],
                      nature: natureId,
                    })}
                  </strong>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={`fine-print${evTotal > 510 ? ' nature-sim-over' : ''}`} role="note">
        Total de EVs: {evTotal}/510{evTotal > 510 ? ' — acima do limite do jogo.' : ''}
      </p>

      {primary.length > 0 || alternate.length > 0 ? (
        <>
          <h4 className="build-subtitle">Golpes sugeridos</h4>
          <SuggestedMovesTabs primary={primary} alternate={alternate} />
          <p className="fine-print">
            {moveData.source === 'pue'
              ? 'As sugestões mantêm o conjunto histórico de golpes da ferramenta (PUE 1.0.14; níveis revalidados em 1.4.0c). A nova compatibilidade informativa não foi incluída nas recomendações. A obtenção, combinação e legalidade não estão confirmadas.'
              : `As duas abas usam o learnset de referência (${moveData.reference ?? 'FR/LG'}), porque ${p.name} não está no dataset de golpes do PUE auditado. Elas acompanham o perfil da natureza escolhida (físico ou especial).`}
          </p>
        </>
      ) : (
        <p className="fine-print">
          Sem sugestão automática. Consulte os golpes disponíveis na ficha.
        </p>
      )}
      <ul className="build-reasons">
        {[...base.reasons, ...base.notes].map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      {onOpenTeam && (
        <button className="text-button build-open-team" onClick={onOpenTeam}>
          Abrir no Montador de Equipe <ArrowRight size={15} />
        </button>
      )}
      <p className="fine-print">
        Simulador com a fórmula e as 25 naturezas do PUE 1.0.11: HP não muda com a natureza; os
        demais atributos variam +10%/−10%. Papel e EVs começam da sugestão automática — ajuste ao
        seu estilo.
      </p>
    </section>
  );
}
