export default function AtlasPointList({ pins, layers, selectedId, onSelect, icons }) {
  const visible = pins.filter((pin) => layers.has(pin.category));
  if (!visible.length) return null;
  return (
    <ul className="atlas-point-list" aria-label="Pontos do local">
      {visible.map((pin) => {
        const Icon = icons[pin.category];
        return (
          <li key={pin.id}>
            <button
              type="button"
              aria-label={`Ver ${pin.name}${pin.pt ? ` (${pin.pt})` : ''}`}
              aria-pressed={selectedId === pin.id}
              onClick={() => onSelect(pin.id)}
            >
              {Icon && <Icon size={14} aria-hidden="true" />}
              {pin.pt ?? pin.name}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
