import { ArrowUpRight, Fish } from 'lucide-react';
import fishing from '../data/pue-fishing.json' with { type: 'json' };
import { destinationForZone } from '../mapPins.js';

const locationNames = { route_22_lake: 'Lago da Rota 22' };
const depthNames = { raso: 'Água rasa', medio: 'Água média', fundo: 'Água funda' };
const formatWeight = (value) =>
  `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

export default function FeebasFishing({ onMapLink }) {
  const records = fishing.registros.filter(({ dex_id }) => dex_id === 349);
  if (!records.length) {
    return (
      <p className="wiki-no-records location-empty">
        Sem registro de pesca de Feebas nas tabelas do projeto.
      </p>
    );
  }

  return (
    <section className="feebas-fishing" aria-label="Pesca no PUE">
      <h4>
        <Fish size={16} aria-hidden="true" /> Pesca no PUE
        {records.every(({ exclusivo_da_pesca }) => exclusivo_da_pesca) && (
          <span className="capture-method">só pescando</span>
        )}
      </h4>
      <p>Feebas aparece nas tabelas de pesca do PUE; não há diferença de dia/noite nos dados.</p>
      <ul className="feebas-fishing-list">
        {records.map((record) => {
          const destination = destinationForZone(record.zona_id);
          const name = locationNames[record.zona_id] ?? record.zona;
          return (
            <li key={`${record.zona_id}-${record.faixa}`}>
              <div className="feebas-fishing-place">
                <strong>{name}</strong>
                {name !== record.zona && <small>{record.zona}</small>}
                {!destination && <small>Zona genérica · Sem posição única no mapa</small>}
              </div>
              <div className="feebas-fishing-details">
                <span>
                  Nv. {record.nivel_min}–{record.nivel_max}
                </span>
                <span>{depthNames[record.faixa] ?? record.faixa}</span>
                <span>{record.vara_minima} ou melhor</span>
                <span>
                  Chance na faixa: <strong>{formatWeight(record.chance_na_faixa_pct)}</strong>
                </span>
              </div>
              {destination && (
                <a
                  className="capture-map-link"
                  href={`#map/place/${destination}`}
                  onClick={onMapLink}
                >
                  {destination === 'route-22' ? 'Ver Rota 22 no mapa' : 'Ver no mapa'}
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              )}
            </li>
          );
        })}
      </ul>
      <p className="fine-print">
        A chance é a da faixa, não a chance por lançamento; 7% das fisgadas sorteiam tesouro.
      </p>
      <small className="feebas-fishing-source">
        Dados de pesca: <strong>PUE {fishing._meta.versao_jogo}</strong>
      </small>
    </section>
  );
}
