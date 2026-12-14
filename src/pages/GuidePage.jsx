import { useState } from 'react';
import { pokemonById } from '../pokedex.js';
import PokemonSprite from '../components/PokemonSprite.jsx';
import { BASE } from '../assetPath.js';
import { chapters } from '../data/guide';
import { pbaLeaders } from '../data/pba-leaders.js';
import release from '../data/pue-release.json' with { type: 'json' };
import gymTeams from '../data/pue-gym-teams.json' with { type: 'json' };
import exploration from '../data/pue-exploration.json' with { type: 'json' };
import versusPortraits from '../data/pue-versus-portraits.json' with { type: 'json' };
import { pad } from '../lib';
import Pokeball from '../components/Pokeball.jsx';
import {
  BookOpen,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
  ArrowRight,
  Check,
  CheckCircle2,
  Sparkles,
  Info,
  Flag,
  MapPin,
} from 'lucide-react';

function ExplorationGuide() {
  const locations = new Map();
  for (const request of exploration.requests) {
    if (!locations.has(request.area)) locations.set(request.area, []);
    locations.get(request.area).push(request);
  }
  const itemLabel = (id) => id.replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <details className="guide-exploration">
      <summary>Exploração e pedidos · {exploration.requests.length} pedidos</summary>
      <h3>Montarias, mergulho e piquenique</h3>
      <p>Desbloqueie o mergulho com a Insígnia do Pântano e após o evento do Gyarados do cabo. Use uma montaria compatível em um ponto de mergulho de Cerulean.</p>
      <p>Pokémon que mergulham: {exploration.diving.join(', ')}.</p>
      <p>A Rota 26 e New Bark Town abrem com {exploration.westernBadges} insígnias.
        Nessas áreas, o nível selvagem vai de até três níveis abaixo do Pokémon mais forte
        da sua equipe ao nível dele, com piso no nível 2.</p>
      <p>O piquenique permite preparar {exploration.mealsPerDay} refeições por dia.</p>
      <details>
        <summary>Ver montarias cadastradas</summary>
        <ul>{exploration.mounts.map(({ name, type }) => <li key={name}>{name} · {type}</li>)}</ul>
      </details>
      <h3>Pedidos por local</h3>
      {[...locations].map(([area, rows]) => (
        <details key={area}>
          <summary>{area}</summary>
          {rows.map(({ id, title, npc, summary, prize }) => (
            <article key={id}>
              <h4>{title} · {npc}</h4>
              <p>{summary}</p>
              <p>Recompensa {[
                prize.dinheiro && '₽ ' + prize.dinheiro.toLocaleString('pt-BR'),
                ...(prize.itens ?? []).map(([item, count]) => count + ' × ' + itemLabel(item)),
              ].filter(Boolean).join(' · ')}</p>
            </article>
          ))}
        </details>
      ))}
    </details>
  );
}

export default function GuidePage({
  progress,
  setProgress,
  chapter,
  setChapter,
  onPokemon,
  onLeaders,
}) {
  const currentIndex = Math.max(0, chapters.findIndex((c) => c.id === chapter));
  const current = chapters[currentIndex];
  const gymLeader = pbaLeaders.find(({ id }) => id === current.gymLeaderId);
  const gym = gymTeams[{ lt_surge: 'surge', giovanni: 'giovanni_gym' }[gymLeader?.id] ?? gymLeader?.id];
  const portrait = gym?.storyPortrait ?? gymLeader?.pueStoryPortrait ?? versusPortraits[current.battleTrainerId];
  const portraitName = gym?.storyName || gymLeader?.pueStoryTrainerName || gymLeader?.name || current.trainerName;
  const trainerSheet = gym?.storySprite ?? gymLeader?.pueStorySprite ?? (current.trainerSheet ? current.trainer + '.png' : null);
  const [failedPortrait, setFailedPortrait] = useState(null);
  const previous = chapters[currentIndex - 1];
  const next = chapters[currentIndex + 1];
  const toggle = (id) =>
    setProgress((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
  return (
    <section>
      <div className="page-title">
        <div>
          <div className="eyebrow">GUIA DA JORNADA</div>
          <h1>Jornada por Kanto.</h1>
          <p>
            Um passo a passo da nova história de Pokémon Ultimate Evolved, adaptado das cenas do
            jogo.
          </p>
        </div>
        <span className="reference-chip">
          <BookOpen size={14} /> Nova história · PUE
        </span>
      </div>
      <p className="info-note">
        Roteiro da História PUE {release.version}, da Vila Pallet até a Liga e o epílogo de
        New Bark Town. As últimas etapas incluem revelações da história.
      </p>
      <ExplorationGuide />
      <div className="guide-intro">
        <div>
          <span className="round-icon">
            <Flag size={20} />
          </span>
          <div>
            <strong>Cada conquista conta.</strong>
            <p>
              Marque as etapas concluídas e continue de onde parou. O progresso do roteiro antigo
              permanece salvo separadamente.
            </p>
          </div>
        </div>
        <span>
          {progress.length} de {chapters.length} etapas
        </span>
        <div className="progress-track">
          <i style={{ width: `${(progress.length / chapters.length) * 100}%` }} />
        </div>
      </div>
      <div className="guide-layout">
        <aside className="chapter-list">
          {chapters.map((c, index) => (
            <button
              className={`${chapter === c.id ? 'active' : ''} ${progress.includes(c.id) ? 'completed' : ''}`}
              key={c.id}
              onClick={() => setChapter(c.id)}
            >
              <span className="chapter-number">
                {progress.includes(c.id) ? <Check size={15} /> : pad(index + 1)}
              </span>
              <span>
                <strong>{c.title}</strong>
                <small>{c.tag}</small>
              </span>
              <ChevronRight size={14} />
            </button>
          ))}
        </aside>
        <article className="chapter-content">
          <div className="chapter-art">
            <div>
              <span className="eyebrow">
                ETAPA {pad(currentIndex + 1)} · {current.tag.toUpperCase()}
              </span>
              <h2>{current.title}</h2>
              <p>
                <MapPin size={14} />
                {current.area}
              </p>
            </div>
            {portrait && portrait !== failedPortrait ? (
              <img
                className="chapter-trainer chapter-trainer-portrait"
                src={`${BASE}trainers/pue/versus/${portrait}`}
                alt={`Retrato de confronto de ${portraitName}`}
                onError={() => setFailedPortrait(portrait)}
              />
            ) : trainerSheet ? (
              <span
                className="chapter-trainer chapter-trainer-sheet"
                role="img"
                aria-label={portraitName || current.trainer.replaceAll('_', ' ')}
                style={{ backgroundImage: `url("${BASE}trainers/pue/${trainerSheet}")` }}
              />
            ) : (
              <img
                className="chapter-trainer"
                src={`${BASE}trainers/${current.trainer}.png`}
                alt={current.trainer.replaceAll('_', ' ')}
              />
            )}
            <PokemonSprite
              className="chapter-pokemon"
              id={current.pokemon}
              alt={pokemonById[current.pokemon].name}
            />
          </div>
          <div className="chapter-body">
            <h3>O que fazer nesta etapa</h3>
            <ol className="step-list">
              {current.steps.map((s, i) => (
                <li key={s}>
                  <span>{i + 1}</span>
                  <p>{s}</p>
                </li>
              ))}
            </ol>
            {current.scenePortrait && (
              <figure className="chapter-scene">
                <img
                  src={`${BASE}trainers/pue/versus/${current.scenePortrait.file}`}
                  alt={`Retrato de ${current.scenePortrait.name}`}
                  loading="lazy"
                />
                <figcaption>{current.scenePortrait.name} · {current.scenePortrait.location}</figcaption>
              </figure>
            )}
            <div className="beginner-tip">
              <span>
                <Sparkles size={18} /> DICA DE TREINADOR
              </span>
              <p>{current.tip}</p>
            </div>
            <div className="chapter-related">
              <button className="secondary-button" onClick={() => onPokemon(current.pokemon)}>
                <Pokeball size={18} /> Conhecer {pokemonById[current.pokemon].name}
                <ArrowUpRight size={15} />
              </button>
              <button className="text-button" onClick={onLeaders}>
                Ver adversários <ArrowRight size={15} />
              </button>
            </div>
            <button
              className={`complete-chapter ${progress.includes(chapter) ? 'done' : ''}`}
              onClick={() => toggle(chapter)}
            >
              <CheckCircle2 size={18} />
              {progress.includes(chapter)
                ? 'Etapa concluída · clique para desfazer'
                : 'Marcar etapa como concluída'}
            </button>
            <div className="chapter-navigation">
              <button disabled={!previous} onClick={() => previous && setChapter(previous.id)}>
                <ChevronLeft size={16} /> Etapa anterior
              </button>
              <button
                disabled={!next}
                onClick={() => next && setChapter(next.id)}
              >
                Próxima etapa <ChevronRight size={16} />
              </button>
            </div>
            <p className="source-note">
              <Info size={14} />
              Baseado nos eventos e dados de batalha da versão atual do PUE. As etapas seguem a
              História PUE, disponível em jogos novos.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
