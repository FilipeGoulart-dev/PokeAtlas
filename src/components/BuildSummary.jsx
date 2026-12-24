import { useState } from 'react';
import { Dumbbell, Leaf, Swords } from 'lucide-react';
import TypeBadge from '../TypeBadge.jsx';
import { typeColors } from '../lib';
import { referenceGame } from '../learnsets.js';
import { STAT_KEYS, STAT_LABELS, STAT_SHORT, statsAt } from '../teamBuilder.js';

/** Bloco compacto: papel, natureza, EVs e atributos finais (Nv. 50 e 100). */
export function BuildStats({ p, build, compact = false }) {
  const lv50 = statsAt(p, build, 50);
  const lv100 = statsAt(p, build, 100);
  return (
    <table className={`build-stats ${compact ? 'compact' : ''}`}>
      <thead>
        <tr>
          <th>Atributo</th>
          <th>Base</th>
          <th>EVs</th>
          <th>Nv. 50</th>
          <th>Nv. 100</th>
        </tr>
      </thead>
      <tbody>
        {STAT_KEYS.map((key) => {
          const up = build.nature.up === key;
          const down = build.nature.down === key;
          return (
            <tr key={key} className={build.evs[key] >= 128 ? 'is-focus' : ''}>
              <th scope="row">
                {compact ? STAT_SHORT[key] : STAT_LABELS[key]}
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
                <span className="ev-bar" aria-hidden="true">
                  <i
                    style={{
                      width: `${(build.evs[key] / 252) * 100}%`,
                      background: typeColors[p.types[0]],
                    }}
                  />
                </span>
                <span className="ev-value">{build.evs[key] || '—'}</span>
              </td>
              <td>{lv50[key]}</td>
              <td>{lv100[key]}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function MoveChips({ moves }) {
  if (!moves.length) return null;
  return (
    <ul className="suggested-moves">
      {moves.map((move) => (
        <li key={move.key} title={move.reason}>
          <TypeBadge type={move.type} />
          <span>
            <strong>{move.name}</strong>
            <small>
              {move.category}
              {move.power > 1 ? ` · ${move.power}` : ''} · {move.source}
            </small>
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Duas abas de golpes sugeridos (4 + 4), como na versão jogada:
 * Aba 1 = principal (STAB + cobertura + apoio);
 * Aba 2 = alternativa curada (STAB secundário, cobertura nova, utilidade/prioridade).
 */
export function SuggestedMovesTabs({ primary, alternate }) {
  const [tab, setTab] = useState('aba1');
  const hasAlternate = alternate?.length > 0;
  if (!primary?.length && !hasAlternate) return null;
  const active = tab === 'aba2' && hasAlternate ? alternate : primary;
  return (
    <div className="suggested-moves-tabs">
      {hasAlternate && (
        <div
          className="segmented suggested-moves-switch"
          role="tablist"
          aria-label="Aba de golpes sugeridos"
        >
          <button
            role="tab"
            aria-selected={tab === 'aba1'}
            className={tab === 'aba1' ? 'active' : ''}
            onClick={() => setTab('aba1')}
          >
            Aba 1 <span>{primary.length}</span>
          </button>
          <button
            role="tab"
            aria-selected={tab === 'aba2'}
            className={tab === 'aba2' ? 'active' : ''}
            onClick={() => setTab('aba2')}
          >
            Aba 2 <span>{alternate.length}</span>
          </button>
        </div>
      )}
      <MoveChips moves={active} />
    </div>
  );
}

export default function BuildSummary({ p, build, moves = [], alternateMoves = [], children }) {
  return (
    <section className="build-summary" aria-label={`Build recomendada para ${p.name}`}>
      {referenceGame(p.id) && (
        <p className="fine-print">
          Build de referência · golpes de {referenceGame(p.id)} (PokeAPI). As regras e a
          disponibilidade em Pokémon Ultimate Evolved podem variar.
        </p>
      )}
      <div className="build-headline">
        <span className="build-role">
          <Swords size={14} /> {build.role.label}
        </span>
        <span className="build-nature" title={build.nature.effect}>
          <Leaf size={14} /> Natureza {build.nature.name}
          <small>{build.nature.effect}</small>
        </span>
        <span className="build-focus">
          <Dumbbell size={14} /> EVs:{' '}
          {STAT_KEYS.filter((k) => build.evs[k])
            .map((k) => `${build.evs[k]} ${STAT_SHORT[k]}`)
            .join(' / ')}
        </span>
      </div>
      <p className="build-role-summary">{build.role.summary}</p>
      <BuildStats p={p} build={build} />
      {moves.length > 0 || alternateMoves.length > 0 ? (
        <>
          <h4 className="build-subtitle">Golpes sugeridos</h4>
          <SuggestedMovesTabs primary={moves} alternate={alternateMoves} />
        </>
      ) : (
        <p className="fine-print">
          Sem sugestão automática. Consulte os golpes disponíveis na ficha.
        </p>
      )}
      <ul className="build-reasons">
        {[...build.reasons, ...build.notes].map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      {children}
    </section>
  );
}
