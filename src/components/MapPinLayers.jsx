import { Disc3, Fish, ScrollText, Sparkles, Swords, Waves } from 'lucide-react';
import PokemonSprite from './PokemonSprite.jsx';
import { pokemonById } from '../pokedex.js';
import { pinSummary } from '../mapPins.js';

// Camadas do painel do pino: tudo que os dados da wiki registram neste
// destino além dos encontros terrestres (que ficam na lista principal do
// painel). Os valores exibidos são a chance dentro da faixa/tabela, nunca a chance total por fisgada ou por minuto.
const FAIXA_LABELS = { raso: 'raso', medio: 'médio', fundo: 'fundo' };
const FAIXA_ORDER = { raso: 0, medio: 1, fundo: 2 };
const HORARIO_LABELS = { any: 'sempre', day: 'dia', night: 'noite' };
const formatPct = (value) =>
  `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
const speciesName = (dexId) => pokemonById[dexId]?.name ?? `#${dexId}`;

function SpeciesRow({ dexId, detail, badge, onPokemon }) {
  return (
    <li>
      <button
        type="button"
        className="map-pin-species"
        onClick={() => onPokemon?.(dexId)}
        aria-label={`Ver captura de ${speciesName(dexId)}`}
      >
        <PokemonSprite id={dexId} alt="" loading="lazy" />
        <span>
          <strong>
            {speciesName(dexId)}
            {badge && <em className="map-pin-badge">{badge}</em>}
          </strong>
          <small>{detail}</small>
        </span>
      </button>
    </li>
  );
}

function LayerSection({ icon: Icon, title, count, children }) {
  return (
    <section className="map-pin-layer" aria-label={title}>
      <h4>
        <Icon size={15} aria-hidden="true" /> {title} <span>{count}</span>
      </h4>
      {children}
    </section>
  );
}

export default function MapPinLayers({ entry, onPokemon }) {
  const summary = pinSummary(entry);
  if (!summary.length) return null;
  return (
    <div className="map-pin-layers">
      <ul className="map-pin-summary" aria-label="Resumo do que há neste lugar">
        {summary.map((item) => (
          <li key={item.id}>{item.label}</li>
        ))}
      </ul>

      {entry.fishing.length > 0 && (
        <LayerSection
          icon={Fish}
          title="Pesca"
          count={`${entry.fishing.reduce((sum, zone) => sum + zone.records.length, 0)} registros`}
        >
          <p className="map-pin-note">
            Chance dentro da faixa (raso/médio/fundo) da zona. Old Rod alcança o raso, Good Rod até
            o médio e Super Rod até o fundo.
          </p>
          {entry.fishing.map((zone) => (
            <details key={zone.zone} className="map-pin-zone">
              <summary>
                {zone.name}
                {zone.water ? ` · ${zone.water}` : ''} · Nv. {zone.levels[0]}–{zone.levels[1]} ·{' '}
                {zone.records.length} registros
              </summary>
              <ul className="map-pin-species-list">
                {[...zone.records]
                  .sort(
                    (a, b) => FAIXA_ORDER[a[1]] - FAIXA_ORDER[b[1]] || b[5] - a[5] || a[0] - b[0],
                  )
                  .map(([dexId, faixa, vara, min, max, chance, , exclusive], index) => (
                    <SpeciesRow
                      key={`${dexId}-${faixa}-${index}`}
                      dexId={dexId}
                      badge={exclusive ? 'só pescando' : null}
                      detail={`${FAIXA_LABELS[faixa] ?? faixa} · ${vara} ou melhor · Nv. ${min}–${max} · chance ${formatPct(chance)}`}
                      onPokemon={onPokemon}
                    />
                  ))}
              </ul>
            </details>
          ))}
        </LayerSection>
      )}

      {entry.swimmers.length > 0 && (
        <LayerSection
          icon={Waves}
          title="Nadadores"
          count={`${entry.swimmers.reduce((sum, zone) => sum + zone.records.length, 0)} registros`}
        >
          <p className="map-pin-note">Chance dentro da tabela de nadadores do local.</p>
          {entry.swimmers.map((zone) => (
            <details key={zone.zone} className="map-pin-zone">
              <summary>
                {zone.name}
                {zone.water ? ` · ${zone.water}` : ''} · {zone.records.length} registros
              </summary>
              <ul className="map-pin-species-list">
                {[...zone.records]
                  .sort((a, b) => b[3] - a[3] || a[0] - b[0])
                  .map(([dexId, min, max, chance, horario, exclusive], index) => (
                    <SpeciesRow
                      key={`${dexId}-${index}`}
                      dexId={dexId}
                      badge={exclusive ? 'só na água' : null}
                      detail={`Nv. ${min}–${max} · chance ${formatPct(chance)} · ${HORARIO_LABELS[horario] ?? horario}`}
                      onPokemon={onPokemon}
                    />
                  ))}
              </ul>
            </details>
          ))}
        </LayerSection>
      )}

      {entry.tms.length > 0 && (
        <LayerSection icon={Disc3} title="TMs neste lugar" count={`${entry.tms.length}`}>
          <ul className="map-pin-text-list">
            {entry.tms.map((tm, index) => (
              <li key={`${tm.id}-${index}`}>
                <strong>{tm.name}</strong>
                <small>{tm.obtain}</small>
              </li>
            ))}
          </ul>
        </LayerSection>
      )}

      {entry.secrets.length > 0 && (
        <LayerSection
          icon={Sparkles}
          title="Segredos e encontros únicos"
          count={`${entry.secrets.length}`}
        >
          {entry.secrets.map((secret) => (
            <details key={secret.dexId} className="map-pin-zone">
              <summary>
                {secret.place} · {secret.level} · {secret.method}
              </summary>
              <ul className="map-pin-species-list">
                <SpeciesRow
                  dexId={secret.dexId}
                  detail={secret.note ?? secret.place}
                  onPokemon={onPokemon}
                />
              </ul>
            </details>
          ))}
        </LayerSection>
      )}

      {entry.requests.length > 0 && (
        <LayerSection icon={ScrollText} title="Pedidos" count={`${entry.requests.length}`}>
          <ul className="map-pin-text-list">
            {entry.requests.map((request) => (
              <li key={request.id}>
                <strong>{request.title}</strong>
                <small>
                  {request.npc} · {request.area}
                </small>
                <small>{request.summary}</small>
              </li>
            ))}
          </ul>
        </LayerSection>
      )}

      {entry.trainers.length > 0 && (
        <LayerSection
          icon={Swords}
          title="Treinadores regionais"
          count={`${entry.trainers.length}`}
        >
          <ul className="map-pin-text-list">
            {entry.trainers.map((trainer, index) => (
              <li key={`${trainer.name}-${index}`}>
                <strong>
                  {trainer.name} <small>· {trainer.area}</small>
                </strong>
                {trainer.party.length > 0 && (
                  <small>
                    {trainer.party
                      .map(([, species, level]) => `${species} Nv. ${level}`)
                      .join(' · ')}
                  </small>
                )}
              </li>
            ))}
          </ul>
        </LayerSection>
      )}
    </div>
  );
}
