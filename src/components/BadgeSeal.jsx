import { useId } from 'react';
import { BADGE_ART } from './badgeArt.js';
import { BADGE_GEM_ART } from '../data/badgeGemArt.js';
import './BadgeSeal.css';

// Insígnia de ginásio compartilhada (Meu Treinador e Diário da jornada).
// Conquistada: pedra preciosa semi-realista aprovada pelo Filipe em
// 20 dez 2026 (badgeGemArt.js), parada, com um brilho de luz varrendo as
// facetas e cintilações pontuais (BadgeSeal.css) — sem aura, sem raios,
// sem flutuação. Faltante: só o desenho vetorial em contorno branco
// (badgeArt.js), apagado, sem a arte colorida e sem brilho.
// O rótulo acessível é de quem chama.
export const BADGE_ID_BY_NAME = {
  Rocha: 'boulder',
  Cascata: 'cascade',
  Trovão: 'thunder',
  'Arco-íris': 'rainbow',
  Alma: 'soul',
  Pântano: 'marsh',
  Vulcão: 'volcano',
  Terra: 'earth',
};

export default function BadgeSeal({ id, won = false, label, title }) {
  const parts = BADGE_ART[id] ?? BADGE_ART.boulder;
  const gem = BADGE_GEM_ART[id] ?? BADGE_GEM_ART.boulder;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <span
      className={`trainer-badge badge-${id}${won ? ' won' : ''}`}
      title={title ?? label}
      aria-label={label}
      role={label ? 'img' : undefined}
      aria-hidden={label ? undefined : true}
    >
      {won ? (
        <span className="badge-gem" style={{ '--badge-gem-art': `url("${gem}")` }}>
          <img src={gem} alt="" aria-hidden="true" draggable="false" />
          <i className="badge-gem-shine" aria-hidden="true" />
          <i className="badge-gem-spark badge-gem-spark-a" aria-hidden="true" />
          <i className="badge-gem-spark badge-gem-spark-b" aria-hidden="true" />
        </span>
      ) : (
        <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <defs>
            {parts.map((part, index) =>
              part.g ? (
                <linearGradient
                  key={index}
                  id={`badge-${uid}-${index}`}
                  x1="0"
                  y1="0"
                  x2="0.35"
                  y2="1"
                >
                  <stop offset="0" stopColor={part.g[0]} />
                  <stop offset="0.55" stopColor={part.g[1]} />
                  <stop offset="1" stopColor={part.g[2]} />
                </linearGradient>
              ) : null,
            )}
          </defs>
          {parts.map((part, index) => (
            <path
              key={index}
              className={part.noOutline ? 'badge-part badge-part-detail' : 'badge-part'}
              d={part.d}
              transform={part.r ? `rotate(${part.r} 50 50)` : undefined}
              fill={part.line ? 'none' : part.g ? `url(#badge-${uid}-${index})` : part.fill}
              fillOpacity={part.o}
              stroke={part.stroke}
              strokeWidth={part.w}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
        </svg>
      )}
    </span>
  );
}
