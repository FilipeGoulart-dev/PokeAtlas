import { lazy, Suspense, useState } from 'react';
import { MapPin, Info, Sun, Moon, Clock, ArrowUpRight } from 'lucide-react';
import locations from './data/pba-locations.js';
import { encounterMapHref, mapEncounterMethod } from './kantoMap.js';
import './captureMap.css';
import staticEncounters from './data/pue-static-encounters.json' with { type: 'json' };
import guideReference from './data/pue-guide-reference.json' with { type: 'json' };
import {
  encounterCeilingNote,
  encounterLevelLabel,
  filterWikiEncounters,
  formatSourceDate,
  periodLabels,
} from './locations';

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
  const filtered = filterWikiEncounters(encounters, period);
  const fixed = staticEncounters[p.id];
  const guideEncounter = guideReference.specialEncounters[p.id];
  const isFeebas = p.id === 349;
  const showNoWildRecords = encounters.length === 0 && !isFeebas && !(fixed && !fixed.scripted);
  return (
    <section className="pokemon-locations" aria-label="Localizações do Pokémon">
      <div className="location-filter">
        <h3>Onde encontrar</h3>
        {encounters.length > 0 && (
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
          {fixed.scripted ? (
            <p>
              O evento de Mewtwo no covil da Caverna de Cerulean está desativado na História PUE.
            </p>
          ) : (
            <>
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
            </>
          )}
        </div>
      )}
      {!fixed && guideEncounter && <p className="info-note">{guideEncounter}</p>}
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
      ) : encounters.length === 0 ? null : (
        <>
          {filtered.length ? (
            <>
              <div className="wiki-table-heading" aria-hidden="true">
                <span>Local</span>
                <span>Nível</span>
                <span>Peso</span>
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
      {(!isFeebas || encounters.length > 0) && (
        <p className="fine-print">
          O peso é o valor do slot na tabela de encontros, não uma porcentagem de chance. Os locais,
          níveis, horários e condições vêm dos arquivos do PUE.
        </p>
      )}
      {encounters.some(({ scalesWithParty }) => scalesWithParty) && (
        <p className="info-note">
          Os níveis selvagens vão do nível ajustado da equipe menos três até esse nível, com mínimo
          de 2. {encounterCeilingNote}
        </p>
      )}
      {(!isFeebas || encounters.length > 0) && (
        <footer className="wiki-location-footer">
          <span className="wiki-original-link" title={locations.source.name}>
            Dados do jogo · {formatSourceDate(locations.source.extractedAt)}
          </span>
        </footer>
      )}
    </section>
  );
}
