import { useState } from 'react';
import { MapPin, Info, Sun, Moon, Clock } from 'lucide-react';
import locations from './data/pba-locations.js';
import staticEncounters from './data/pue-static-encounters.json' with { type: 'json' };
import { encounterLevelLabel, filterWikiEncounters, formatSourceDate, periodLabels } from './locations';

function formatWeight(value) {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(value);
}

function EncounterRow({ encounter }) {
  const { location, weight, period } = encounter;
  const PeriodIcon = period === 'dia' ? Sun : period === 'noite' ? Moon : Clock;
  return (
    <article className="wiki-encounter">
      <div className="wiki-encounter-name">
        <span className="wiki-pin">
          <MapPin size={15} />
        </span>
        <strong>{location}{encounter.form ? ' · ' + encounter.form : ''}</strong>
      </div>
      <span className="wiki-level">
        {encounterLevelLabel(encounter)}
      </span>
      <span className="wiki-chance" aria-label={`Peso do slot: ${weight}`}>
        Peso {formatWeight(weight)}
      </span>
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

export default function PokemonLocations({ p }) {
  const [period, setPeriod] = useState('all');
  const entry = locations.species[p.id];
  const encounters = entry?.encounters || [];
  const filtered = filterWikiEncounters(encounters, period);
  const fixed = staticEncounters[p.id];
  return (
    <section className="pokemon-locations" aria-label="Localizações do Pokémon">
      <div className="location-filter">
        <h3>Locais de captura</h3>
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
        <p className="info-note">
          {fixed.scripted ? (
            <>A História PUE 1.0 desativa o evento de Mewtwo no covil da Caverna de Cerulean.</>
          ) : (
            <><strong>Encontro fixo · Nv. {fixed.level}.</strong>{' '}
              {fixed.place}. Na História PUE, volta ao habitat depois de ser libertado no terraço da Silph Co.</>
          )}
        </p>
      )}
      {!entry ? (
        <div className="wiki-pending location-empty">
          <MapPin size={20} />
          <p>Não há dados de encontro de {p.name} nas tabelas do projeto.</p>
          <small>A presença na Pokédex nacional não confirma a disponibilidade no jogo.</small>
        </div>
      ) : encounters.length === 0 ? (
        <div className="wiki-no-records location-empty">
          <Info size={20} />
          <p>Sem registro de encontro selvagem nas tabelas do projeto.</p>
          <small>Isso não exclui obtenção por evolução, presente ou evento.</small>
        </div>
      ) : (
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
                  />
                ))}
              </div>
            </>
          ) : (
            <p className="wiki-filter-empty">Nenhum registro neste horário.</p>
          )}
        </>
      )}
      <p className="fine-print">
        O peso é o valor do slot na tabela de encontros, não uma porcentagem de chance. Os locais,
        níveis, horários e condições vêm dos arquivos do PUE. Nas Profundezas de Cerulean,
        os níveis selvagens variam do nível mais alto da equipe menos três até o nível mais alto,
        com mínimo de 2. A faixa entre parênteses indica quando cada espécie aparece.
      </p>
      <footer className="wiki-location-footer">
        <span className="wiki-original-link" title={locations.source.name}>
          Dados do jogo · {formatSourceDate(locations.source.extractedAt)}
        </span>
      </footer>
    </section>
  );
}
