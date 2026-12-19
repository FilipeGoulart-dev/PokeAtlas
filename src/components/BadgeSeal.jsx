import {
  Droplets,
  Earth,
  Flame,
  Heart,
  Leaf,
  Mountain,
  Rainbow,
  Sparkles,
  Zap,
} from 'lucide-react';
import './BadgeSeal.css';

// Selo de insígnia compartilhado (Meu Treinador e Diário da jornada).
// Conquistada: textura + energia animada do tipo do ginásio.
// Faltante: apagada, sem efeito. O rótulo acessível é de quem chama.
export const BADGE_ICONS = {
  boulder: Mountain,
  cascade: Droplets,
  thunder: Zap,
  rainbow: Rainbow,
  soul: Heart,
  volcano: Flame,
  marsh: Leaf,
  earth: Earth,
};

// Nome da insígnia (como aparece no Guia/Diário) → id do selo.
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

export default function BadgeSeal({ id, won = false, iconSize = 19, label, title }) {
  const Icon = BADGE_ICONS[id] ?? Sparkles;
  return (
    <span
      className={`trainer-badge badge-${id}${won ? ' won' : ''}`}
      title={title ?? label}
      aria-label={label}
      role={label ? 'img' : undefined}
      aria-hidden={label ? undefined : true}
    >
      <span className="badge-energy" aria-hidden="true" />
      <Icon size={iconSize} aria-hidden="true" />
    </span>
  );
}
