import { lazy, Suspense, useState } from 'react';
import { MapPin, Info, Sun, Moon, Clock, ArrowUpRight } from 'lucide-react';
import locations from './data/pba-locations.js';
import { encounterMapHref, mapEncounterMethod } from './kantoMap.js';
import './captureMap.css';
import PokemonEventLocations from './components/PokemonEventLocations.jsx';
import staticEncounters from './data/pue-static-encounters.json' with { type: 'json' };
import guideReference from './data/pue-guide-reference.json' with { type: 'json' };
import fishingLocations from './data/pue-fishing-encounters.json' with { type: 'json' };
import {
  encounterCeilingNote,
  encounterLevelLabel,
  filterWikiEncounters,
  formatChance,
  formatSourceDate,
  periodLabels,
} from './locations';

const tierLabels = {
  comum: 'Comum',
  incomum: 'Incomum',
  raro: 'Raro',
  ultra_raro: 'Ultra raro',
  lendario: 'Lendário',
};
const behaviourLabels = { passive: 'Passivo', flee: 'Tende a fugir', aggressive: 'Agressivo' };

const FeebasFishing = lazy(() => import('./components/FeebasFishing.jsx'));

function formatWeight(value) {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(value);
}

function MapEncounterLink({ href, location, onMapLink, onAddCaptureTarget, plannedHref }) {
  return href ? (
    <div className="capture-map-actions">
      <a
        className="capture-map-link"
        href={href}
        aria-label={'Ver no mapa: ' + location}
        onClick={onMapLink}
      >
        Ver no mapa <ArrowUpRight size={13} aria-hidden="true" />
      </a>
      {onAddCaptureTarget && (
        <button
          type="button"
          className="text-button capture-route-pin"
          aria-label={'Planejar captura em ' + location}
          disabled={href === plannedHref}
          onClick={() => onAddCaptureTarget(href)}
        >
          {href === plannedHref ? 'No roteiro' : 'Planejar aqui'}
        </button>
      )}
    </div>
  ) : (
    <small className="capture-map-unavailable">Sem ponto no mapa</small>
  );
}

function EncounterRow({ encounter, pokemonId, onMapLink, onAddCaptureTarget, plannedHref }) {
  const { location, weight, period } = encounter;
  const method = { fishing: 'Pesca', water: 'Nado ou mergulho', horde: 'Manada' }[
    mapEncounterMethod(encounter)
  ];
  const PeriodIcon = period === 'dia' ? Sun : period === 'noite' ? Moon : Clock;
  return (
    <article className="wiki-encounter">
      <div className="wiki-encounter-name">
        <span className="wiki-pin">
          <MapPin size={15} />
        </span>
        <div>
          <strong>
            {location}
            {encounter.form ? ' · ' + encounter.form : ''}
          </strong>
          {method && <small className="capture-method">{method}</small>}
          {(tierLabels[encounter.tier] || behaviourLabels[encounter.behaviour]) && (
            <small className="capture-traits">
              {tierLabels[encounter.tier] && <span>{tierLabels[encounter.tier]}</span>}
              {tierLabels[encounter.tier] && behaviourLabels[encounter.behaviour] && ' · '}
              {behaviourLabels[encounter.behaviour] && (
                <span>{behaviourLabels[encounter.behaviour]}</span>
              )}
            </small>
          )}
          <MapEncounterLink
            href={encounterMapHref(pokemonId, encounter)}
            location={location}
            onMapLink={onMapLink}
            onAddCaptureTarget={onAddCaptureTarget}
            plannedHref={plannedHref}
          />
        </div>
      </div>
      <span className="wiki-level">{encounterLevelLabel(encounter)}</span>
      {encounter.disguised ? (
        <span className="wiki-chance">Disfarçado</span>
      ) : encounter.chance != null ? (
        <span
          className="wiki-chance"
          aria-label={`Chance de encontro: ${formatChance(encounter.chance)}`}
        >
          {formatChance(encounter.chance)}
        </span>
      ) : (
        <span className="wiki-chance" aria-label={`Peso do slot: ${weight}`}>
          Peso {formatWeight(weight)}
        </span>
      )}
      <span
        className={`wiki-period period-${period}`}
        aria-label={`Horário: ${periodLabels[period] || 'não informado'}`}
      >
        <PeriodIcon size={12} />
        {periodLabels[period] || 'Não informado'}
      </span>
    </article>
  );
}

export default function PokemonLocations({ p, onMapLink, onAddCaptureTarget, plannedHref }) {
  const [period, setPeriod] = useState('all');
  const entry = locations.species[p.id];
  const encounters = entry?.encounters || [];
  const isFeebas = p.id === 349;
  // A pesca entra na mesma lista da ficha (o Feebas mantém o painel próprio).
  const fishing = isFeebas ? [] : fishingLocations.species[p.id] || [];
  const allEncounters = [...encounters, ...fishing];
  const filtered = filterWikiEncounters(allEncounters, period);
  const fixed = staticEncounters[p.id];
  const guideEncounter = guideReference.specialEncounters[p.id];
  const showNoWildRecords = allEncounters.length === 0 && !isFeebas && !(fixed && !fixed.scripted);
  return (
    <section className="pokemon-locations" aria-label="Localizações do Pokémon">
      <div className="location-filter">
        <h3>Onde encontrar</h3>
        {allEncounters.length > 0 && (
          <select
            aria-label="Período do encontro"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="all">Todos os horários</option>
            <option value="dia">Dia</option>
            <option value="noite">Noite</option>
          </select>
        )}
      </div>
      {fixed && (
        <div className="info-note capture-fixed">
          <p>
            <strong>
              {fixed.method ?? 'Encontro fixo'} · {fixed.levelText ?? 'Nv. ' + fixed.level}.
            </strong>{' '}
            {fixed.place}. {fixed.note}
          </p>
          <MapEncounterLink
            href={encounterMapHref(p.id, { location: fixed.place, nodeId: fixed.nodeId })}
            location={fixed.place}
            onMapLink={onMapLink}
            onAddCaptureTarget={onAddCaptureTarget}
            plannedHref={plannedHref}
          />
        </div>
      )}
      {!fixed && guideEncounter && <p className="info-note">{guideEncounter}</p>}
      <PokemonEventLocations pokemonId={p.id} onMapLink={onMapLink} />
      {isFeebas && (
        <Suspense fallback={<p className="subtle">Carregando dados de pesca…</p>}>
          <FeebasFishing onMapLink={onMapLink} />
        </Suspense>
      )}
      {!entry && !isFeebas ? (
        <div className="wiki-pending location-empty">
          <MapPin size={20} />
          <p>Não há dados de encontro de {p.name} nas tabelas do projeto.</p>
          <small>A presença na Pokédex nacional não confirma a disponibilidade no jogo.</small>
        </div>
      ) : showNoWildRecords ? (
        <div className="wiki-no-records location-empty">
          <Info size={20} />
          <p>Sem registro de encontro selvagem nas tabelas do projeto.</p>
          <small>Isso não exclui obtenção por evolução, presente ou evento.</small>
        </div>
      ) : allEncounters.length === 0 ? null : (
        <>
          {filtered.length ? (
            <>
              <div className="wiki-table-heading" aria-hidden="true">
                <span>Local</span>
                <span>Nível</span>
                <span>Chance</span>
                <span>Horário</span>
              </div>
              <div className="wiki-encounter-list">
                {filtered.map((encounter, i) => (
                  <EncounterRow
                    key={`${encounter.location}-${encounter.period}-${i}`}
                    encounter={encounter}
                    pokemonId={p.id}
                    onMapLink={onMapLink}
                    onAddCaptureTarget={onAddCaptureTarget}
                    plannedHref={plannedHref}
                  />
                ))}
              </div>
            </>
          ) : (
            <p className="wiki-filter-empty">Nenhum registro neste horário.</p>
          )}
        </>
      )}
      {(!isFeebas || allEncounters.length > 0) && (
        <p className="fine-print">
          A chance é a parte do Pokémon no total da tabela de encontros daquele local e método,
          calculada dos arquivos do PUE. Nas tabelas que escalam com o nível da equipe e nos
          encontros que só aparecem com chuva, o jogo não define uma chance fixa — nesses casos,
          mostramos o peso do slot.
        </p>
      )}
      {encounters.some(({ scalesWithParty }) => scalesWithParty) && (
        <p className="info-note">
          Os níveis selvagens vão do nível ajustado da equipe menos três até esse nível, com mínimo
          de 2. {encounterCeilingNote}
        </p>
      )}
      {(!isFeebas || allEncounters.length > 0) && (
        <footer className="wiki-location-footer">
          <span className="wiki-original-link" title={locations.source.name}>
            Dados do jogo · {formatSourceDate(locations.source.extractedAt)}
          </span>
        </footer>
      )}
    </section>
  );
}
