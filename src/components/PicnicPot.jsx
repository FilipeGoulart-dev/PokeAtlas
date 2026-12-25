import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { itemImage } from '../guideCatalogue.js';
import { PUE_DISH_ART } from '../data/pueItemArt.js';
import {
  addBaseItem,
  addBerry,
  autoPlaceBerry,
  baseItemIds,
  baseItemNames,
  baseItemNamesEn,
  berryNames,
  berryNamesEn,
  cookingBerries,
  dishNames,
  dishRequirements,
  emptyPot,
  flavorNames,
  flavorSummary,
  matchRecipe,
  picnicItemColors,
  removeBaseItem,
  removeBerry,
  statusNames,
  statusSummary,
  statNames,
} from '../picnic.js';
import './PicnicPot.css';

const percent = new Intl.NumberFormat('pt-BR', { style: 'percent' });

// Arte do item pela mesma regra do catálogo de itens: frutas, ingredientes
// e cogumelos usam a arte de pueItemArt.js (desenhada para a wiki ou a do
// próprio jogo, no caso dos ingredientes); sem arte, o chip cai para o
// ponto com a cor registrada do item.
function ItemArt({ enName, itemId }) {
  const [failed, setFailed] = useState(false);
  const image = itemImage({ name: enName, id: itemId }, []);
  if (image && !failed) {
    return (
      <img
        className="picnic-art"
        src={image.url || `${import.meta.env.BASE_URL}items/${image.file}`}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span
      className="picnic-dot"
      style={{ backgroundColor: picnicItemColors[itemId] ?? '#9aa7b1' }}
      aria-hidden="true"
    />
  );
}

const shortBerryName = (berryId) => berryNames[berryId].replace(/^Fruta /, '');

export default function PicnicPot() {
  const [pot, setPot] = useState(emptyPot);
  const [activeSlot, setActiveSlot] = useState(null);
  const [note, setNote] = useState('');
  const recipe = matchRecipe(pot.base);
  const potEmpty = Object.keys(pot.base).length === 0;

  const fail = (error, berryId) => {
    setNote(
      error === 'sem-status'
        ? `A ${berryNames[berryId]} não cobre nenhum status; ela só entra nas vagas de sabor.`
        : error === 'sem-prato'
          ? 'Monte primeiro a base exata de um prato para abrir as vagas de frutas.'
          : 'As vagas deste prato já estão cheias.',
    );
  };

  const placeBerry = (berryId, slot) => {
    const result = slot ? addBerry(pot, berryId, slot) : autoPlaceBerry(pot, berryId);
    if (result.error) {
      fail(result.error, berryId);
      return;
    }
    setPot(result.pot);
    setNote('');
    setActiveSlot(null);
  };

  const changeBase = (next) => {
    setPot(next);
    setNote('');
    setActiveSlot(null);
  };

  const onDragStart = (event, payload) => {
    event.dataTransfer.setData('text/plain', JSON.stringify(payload));
    event.dataTransfer.effectAllowed = 'copy';
  };

  const readDrop = (event) => {
    event.preventDefault();
    try {
      return JSON.parse(event.dataTransfer.getData('text/plain'));
    } catch {
      return null;
    }
  };

  const onPotDrop = (event) => {
    const payload = readDrop(event);
    if (!payload) return;
    if (payload.kind === 'base') changeBase(addBaseItem(pot, payload.id));
    else if (payload.kind === 'berry') placeBerry(payload.id, null);
  };

  const onSlotDrop = (slot) => (event) => {
    const payload = readDrop(event);
    if (payload?.kind === 'berry') placeBerry(payload.id, slot);
  };

  const renderSlots = (slot, count, filled) => {
    if (!count) return null;
    return (
      <div className="picnic-slot-group">
        <span className="picnic-slot-label">
          {slot === 'flavor' ? 'Vagas de sabor' : 'Vagas de status'}
        </span>
        <div className="picnic-slot-row">
          {Array.from({ length: count }, (_, index) => {
            const berryId = filled[index];
            if (berryId) {
              return (
                <button
                  key={index}
                  type="button"
                  className="picnic-slot is-filled"
                  aria-label={`Remover ${berryNames[berryId]} da vaga de ${slot === 'flavor' ? 'sabor' : 'status'}`}
                  onClick={() => setPot(removeBerry(pot, slot, index))}
                >
                  <ItemArt enName={berryNamesEn[berryId]} itemId={berryId} />
                  {shortBerryName(berryId)}
                </button>
              );
            }
            return (
              <button
                key={index}
                type="button"
                className={`picnic-slot is-empty${activeSlot === slot ? ' is-active' : ''}`}
                aria-pressed={activeSlot === slot}
                aria-label={`Escolher fruta para a vaga de ${slot === 'flavor' ? 'sabor' : 'status'}`}
                onClick={() => setActiveSlot(activeSlot === slot ? null : slot)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={onSlotDrop(slot)}
              >
                {slot === 'flavor' ? 'Sabor' : 'Status'}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const favored = recipe ? flavorSummary(pot) : [];
  const covered = recipe ? statusSummary(pot) : [];

  return (
    <div className="picnic-pot-tool">
      <p>
        Toque em um ingrediente para colocá-lo na panela — no computador, você também pode arrastar.
        Toque em um item dentro da panela para retirá-lo.
      </p>
      <div className="picnic-layout">
        <div className="picnic-palette">
          <div role="group" aria-label="Ingredientes-base">
            <h4 className="picnic-palette-title">Ingredientes-base</h4>
            <div className="picnic-chips">
              {baseItemIds.map((itemId) => (
                <button
                  key={itemId}
                  type="button"
                  className="picnic-chip"
                  draggable
                  onDragStart={(event) => onDragStart(event, { kind: 'base', id: itemId })}
                  onClick={() => changeBase(addBaseItem(pot, itemId))}
                >
                  <ItemArt enName={baseItemNamesEn[itemId]} itemId={itemId} />
                  {baseItemNames[itemId]}
                  {(pot.base[itemId] ?? 0) > 0 && (
                    <span className="picnic-count">×{pot.base[itemId]}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
          <div role="group" aria-label="Frutas da mesa de cozinha">
            <h4 className="picnic-palette-title">Frutas da mesa de cozinha</h4>
            <div className="picnic-chips">
              {cookingBerries.map((berry) => (
                <button
                  key={berry.id}
                  type="button"
                  className="picnic-chip"
                  draggable
                  onDragStart={(event) => onDragStart(event, { kind: 'berry', id: berry.id })}
                  onClick={() => placeBerry(berry.id, activeSlot)}
                >
                  <ItemArt enName={berryNamesEn[berry.id]} itemId={berry.id} />
                  <span className="picnic-chip-text">
                    {berryNames[berry.id]}
                    <small>{flavorNames[berry.flavor]}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="picnic-stage">
          <div
            className={`picnic-pot-zone${recipe ? ' is-ready' : ''}`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={onPotDrop}
          >
            <div className="picnic-pot-visual" aria-hidden="true">
              <span className="picnic-steam s1" />
              <span className="picnic-steam s2" />
              <span className="picnic-steam s3" />
              <div className="picnic-pot-body" />
            </div>
            {potEmpty ? (
              <p className="picnic-pot-empty">Panela vazia</p>
            ) : (
              <ul className="picnic-pot-contents" aria-label="Conteúdo da panela">
                {Object.entries(pot.base).map(([itemId, count]) => (
                  <li key={itemId}>
                    <button
                      type="button"
                      className="picnic-chip in-pot"
                      aria-label={`Remover ${baseItemNames[itemId]} da panela`}
                      onClick={() => changeBase(removeBaseItem(pot, itemId))}
                    >
                      <ItemArt enName={baseItemNamesEn[itemId]} itemId={itemId} />
                      {baseItemNames[itemId]}
                      {count > 1 && <span className="picnic-count">×{count}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            className="secondary-button picnic-clear"
            disabled={potEmpty && pot.flavor.length === 0 && pot.status.length === 0}
            onClick={() => {
              setPot(emptyPot());
              setNote('');
              setActiveSlot(null);
            }}
          >
            <Trash2 size={14} aria-hidden="true" /> Esvaziar panela
          </button>
          {recipe && (
            <div className="picnic-slots">
              {renderSlots('flavor', recipe.flavor_slots, pot.flavor)}
              {renderSlots('status', recipe.status_slots, pot.status)}
            </div>
          )}
        </div>
      </div>
      {note && (
        <p className="picnic-note" role="status">
          {note}
        </p>
      )}
      <div className="guide-tool-result picnic-result" aria-live="polite">
        {recipe ? (
          <>
            <p>
              <img
                className="picnic-result-art"
                src={PUE_DISH_ART[recipe.id]}
                alt=""
                loading="lazy"
              />
              <strong>{dishNames[recipe.id]}</strong>
              {' · '}
              Requisito: {dishRequirements[recipe.id]}
            </p>
            <ul>
              <li>Cura imediata: {percent.format(recipe.heal)}</li>
              <li>Duração do bônus: {recipe.duration_min + ' minutos'}</li>
              <li>XP de Cuidador: {recipe.xp}</li>
            </ul>
            {favored.length > 0 && (
              <p>
                Atributos favorecidos:{' '}
                {favored.map(({ stat }) => (
                  <span key={stat} className="picnic-tag">
                    {statNames[stat]} ↑
                  </span>
                ))}{' '}
                Atributos opostos:{' '}
                {favored.map(({ opposite }) => (
                  <span key={opposite} className="picnic-tag is-opposite">
                    {statNames[opposite]} ↓
                  </span>
                ))}
              </p>
            )}
            {covered.length > 0 && (
              <p>
                Status cobertos:{' '}
                {covered.map((status) => (
                  <span key={status} className="picnic-tag">
                    {statusNames[status]}
                  </span>
                ))}
              </p>
            )}
          </>
        ) : potEmpty ? (
          <p>
            Monte a base de um prato com os ingredientes-base. Quando a combinação bater com uma
            receita do jogo, ela é reconhecida e as vagas de frutas abrem.
          </p>
        ) : (
          <p>
            Dessa mistura não sai nenhum prato do jogo. Cada receita pede uma combinação exata de
            ingredientes-base — ajuste a panela ou esvazie para recomeçar.
          </p>
        )}
      </div>
      <p className="fine-print">
        Os dados do jogo registram a direção do efeito de cada fruta — qual atributo sobe e qual
        desce. A força exata de cada fruta fica no código do jogo e não é exibida aqui.
      </p>
    </div>
  );
}
