import { useState } from 'react';
import { PUE_ITEM_ART_PICKUPS } from '../data/pueItemArtPickups.js';

// Arte do item de um pino de pickup, ou null quando o pino não é de item,
// não traz o id do item ou o item não está no módulo leve de arte dos
// pickups (pinos sem casamento caem no ícone Package de sempre).
export function pinItemArt(pin) {
  if (!pin || pin.category !== 'item' || !pin.item) return null;
  return PUE_ITEM_ART_PICKUPS[pin.item] ?? null;
}

// Pino de item escondido COM arte: recebe o tratamento sutil de escondido
// (ícone continua visível e identificável, só com sinal discreto).
export function isHiddenItemPin(pin) {
  return Boolean(pin?.hidden && pinItemArt(pin));
}

// Ícone do item do pino, decorativo: o botão/linha que o contém continua
// identificando o item por texto (title/aria-label/nome). Se a imagem
// falhar ao carregar, volta ao conteúdo de reserva recebido (Package).
export default function PinItemArt({ pin, size = 18, className = '', fallback = null }) {
  const [failed, setFailed] = useState(false);
  const art = pinItemArt(pin);
  if (!art || failed) return fallback;
  return (
    <img
      className={className}
      src={art}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      draggable="false"
      onError={() => setFailed(true)}
    />
  );
}
