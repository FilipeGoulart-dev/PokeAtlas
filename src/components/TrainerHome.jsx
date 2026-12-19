import {
  ChevronRight,
  Clock,
  Download,
  Droplets,
  Earth,
  Flame,
  Heart,
  Leaf,
  MapPin,
  Mountain,
  Rainbow,
  Sparkles,
  Upload,
  Wallet,
  Zap,
} from 'lucide-react';
import PokemonSprite from './PokemonSprite.jsx';
import { trainerAvatarPath } from '../trainerProfile.js';
import { TRAINER_TOOLS } from '../trainerHome.js';
import './TrainerHome.css';

const BADGE_ICONS = {
  boulder: Mountain,
  cascade: Droplets,
  thunder: Zap,
  rainbow: Rainbow,
  soul: Heart,
  volcano: Flame,
  marsh: Leaf,
  earth: Earth,
};

const formatPercent = (value) => `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

function BadgeSeals({ insignias }) {
  return (
    <ul className="trainer-badges" aria-label="Insígnias de ginásio">
      {insignias.map((badge) => {
        const Icon = BADGE_ICONS[badge.id] ?? Sparkles;
        const label = badge.conquistada
          ? `${badge.nome_pt} — conquistada (${badge.lider}, ${badge.cidade})`
          : `${badge.nome_pt} — ainda não conquistada (${badge.lider}, ${badge.cidade})`;
        return (
          <li
            key={badge.id}
            className={`trainer-badge badge-${badge.id}${badge.conquistada ? ' won' : ''}`}
            title={label}
            aria-label={label}
          >
            <Icon size={19} aria-hidden="true" />
          </li>
        );
      })}
    </ul>
  );
}

const EMPTY_BADGES = [
  'boulder',
  'cascade',
  'thunder',
  'rainbow',
  'soul',
  'volcano',
  'marsh',
  'earth',
].map((id) => ({
  id,
  nome_pt: 'Insígnia',
  lider: 'a informar',
  cidade: 'a informar',
  conquistada: false,
}));

/**
 * Topo visual do Meu Treinador, em formato de cartão do treinador.
 * Com save importado mostra nome do jogo, insígnias, tempo e localização;
 * sem save, convida a importar — sem nenhum número inventado.
 */
export function TrainerHeroCard({ profile, model, manualLine, onOpenSettings, onImportSave }) {
  return (
    <div className="trainer-hero trainer-hero-card">
      <div className="trainer-hero-main">
        <img src={trainerAvatarPath(profile.avatar)} alt={`Avatar: ${profile.avatar.name}`} />
        <div className="trainer-hero-info">
          <div className="eyebrow">PASSE DE TREINADOR</div>
          <h1>{model ? model.nome : profile.name}</h1>
          {model ? (
            <ul className="trainer-hero-chips">
              <li>
                <Clock size={13} aria-hidden="true" /> {model.tempo} de jogo
              </li>
              {model.localizacao && (
                <li>
                  <MapPin size={13} aria-hidden="true" /> {model.localizacao}
                </li>
              )}
              <li>
                <Wallet size={13} aria-hidden="true" /> {model.dinheiro}
              </li>
              {model.shinies > 0 && (
                <li>
                  <Sparkles size={13} aria-hidden="true" /> {model.shinies}{' '}
                  {model.shinies === 1 ? 'shiny' : 'shinies'}
                </li>
              )}
            </ul>
          ) : (
            <p className="trainer-hero-empty">
              Vincule seu save do Ultimate Evolved para ver insígnias, equipe e progresso aqui — a
              leitura é 100% local, nada sai do seu navegador.
            </p>
          )}
          <p className="trainer-hero-manual">{manualLine}</p>
        </div>
        <div className="trainer-hero-actions">
          {!model && (
            <button className="primary-button" onClick={onImportSave}>
              <Upload size={15} aria-hidden="true" /> Importar meu save
            </button>
          )}
          <button className="secondary-button" onClick={onOpenSettings}>
            <Download size={15} aria-hidden="true" /> Backup do progresso
          </button>
        </div>
      </div>
      <div className="trainer-hero-badges">
        <BadgeSeals insignias={model ? model.insignias : EMPTY_BADGES} />
        <span>
          {model
            ? `${model.insigniasTotal} de ${model.insignias.length} insígnias`
            : 'Suas insígnias aparecem aqui ao importar o save'}
        </span>
      </div>
    </div>
  );
}

function ProgressRing({ percentual, label, valor, total }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.min(100, Math.max(0, percentual)) / 100) * circumference;
  return (
    <div
      className="trainer-ring"
      role="img"
      aria-label={`${label}: ${valor} de ${total} (${formatPercent(percentual)})`}
    >
      <svg viewBox="0 0 84 84" aria-hidden="true">
        <circle className="trainer-ring-track" cx="42" cy="42" r={radius} />
        <circle
          className="trainer-ring-fill"
          cx="42"
          cy="42"
          r={radius}
          strokeDasharray={`${filled} ${circumference}`}
          opacity={percentual > 0 ? 1 : 0}
        />
      </svg>
      <strong>{formatPercent(percentual)}</strong>
    </div>
  );
}

function ProgressBars({ indicadores }) {
  return (
    <ul className="trainer-progress-bars">
      {indicadores.map((item) => (
        <li key={item.id}>
          <div className="trainer-progress-head">
            <strong>{item.label}</strong>
            <span>
              {item.valor}/{item.total}
            </span>
          </div>
          <span
            className="progress-track trainer-progress-track"
            role="progressbar"
            aria-label={item.label}
            aria-valuenow={Math.round(item.percentual)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <i style={{ width: `${item.percentual}%` }} />
          </span>
          <small>{item.detalhe}</small>
        </li>
      ))}
    </ul>
  );
}

function TeamPreview({ equipe, onOpenTeam, onPokemon }) {
  if (!equipe.length) return null;
  return (
    <section className="trainer-home-section" aria-labelledby="trainer-home-team">
      <div className="trainer-home-section-head">
        <h2 id="trainer-home-team">Sua equipe atual</h2>
        <button className="text-button" onClick={onOpenTeam}>
          Abrir no simulador <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
      <ul className="trainer-team-preview">
        {equipe.map((mon, index) => (
          <li key={`${mon.species}-${index}`}>
            <button
              className="trainer-team-slot"
              onClick={() => (mon.id ? onPokemon(mon.id) : onOpenTeam())}
              aria-label={
                mon.id
                  ? `Ver ${mon.nickname || mon.species}, nível ${mon.level}`
                  : `${mon.nickname || mon.species}, nível ${mon.level}`
              }
            >
              {mon.id ? (
                <PokemonSprite id={mon.id} alt="" />
              ) : (
                <span className="trainer-team-unknown" aria-hidden="true">
                  ?
                </span>
              )}
              <strong>
                {mon.nickname || mon.species}
                {mon.shiny && <Sparkles size={12} aria-hidden="true" />}
              </strong>
              <small>
                {mon.nickname ? `${mon.species} · ` : ''}Nv. {mon.level}
              </small>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ToolGrid({ onSelectTab, navigate }) {
  return (
    <section className="trainer-home-section" aria-labelledby="trainer-home-tools">
      <div className="trainer-home-section-head">
        <h2 id="trainer-home-tools">Ferramentas do treinador</h2>
      </div>
      <ul className="trainer-tool-grid">
        {TRAINER_TOOLS.map((tool) => (
          <li key={tool.id}>
            <button
              className={`trainer-tool-card${tool.destaque ? ' featured' : ''}`}
              style={{ '--tool-color': tool.cor }}
              onClick={() => (tool.route ? navigate(tool.route) : onSelectTab(tool.tab))}
            >
              <span className="trainer-tool-emoji" aria-hidden="true">
                {tool.emoji}
              </span>
              <span className="trainer-tool-text">
                <strong>
                  {tool.titulo}
                  {tool.destaque && <em className="trainer-tool-tag">destaque</em>}
                </strong>
                <small>{tool.descricao}</small>
              </span>
              <ChevronRight size={18} aria-hidden="true" className="trainer-tool-arrow" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Página inicial do Meu Treinador: cartões de ferramentas logo abaixo do
 * cartão do treinador; progresso e equipe vêm depois. Sem barra de abas. */
export default function TrainerHome({ model, manual, onSelectTab, navigate, onPokemon }) {
  return (
    <div className="trainer-home">
      <ToolGrid onSelectTab={onSelectTab} navigate={navigate} />
      {model ? (
        <section className="trainer-home-section" aria-labelledby="trainer-home-progress">
          <div className="trainer-home-section-head">
            <h2 id="trainer-home-progress">Seu progresso no Ultimate Evolved</h2>
          </div>
          <div className="trainer-progress-card">
            <div className="trainer-progress-overall">
              <ProgressRing
                percentual={model.progressoGeral}
                label="Progresso geral"
                valor={Math.round(model.progressoGeral)}
                total={100}
              />
              <p>
                <strong>Progresso geral</strong>
                <small>média de Pokédex, insígnias, pedidos, lugares e segredos</small>
              </p>
            </div>
            <ProgressBars indicadores={model.indicadores} />
          </div>
        </section>
      ) : (
        <section className="trainer-home-section" aria-labelledby="trainer-home-progress">
          <div className="trainer-home-section-head">
            <h2 id="trainer-home-progress">Seu registro na wiki</h2>
          </div>
          <div className="trainer-progress-card">
            <div className="trainer-progress-overall">
              <ProgressRing
                percentual={manual.percentualCapturas}
                label="Pokédex nacional (registro manual)"
                valor={manual.capturados}
                total={manual.totalDex}
              />
              <p>
                <strong>Pokédex nacional</strong>
                <small>registro manual — importe o save para sincronizar com o jogo</small>
              </p>
            </div>
            <ProgressBars indicadores={manual.indicadores} />
          </div>
        </section>
      )}
      {model && (
        <TeamPreview
          equipe={model.equipe}
          onOpenTeam={() => onSelectTab('team')}
          onPokemon={onPokemon}
        />
      )}
    </div>
  );
}
