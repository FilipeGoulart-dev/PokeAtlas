import { pokemonById } from '../pokedex.js';
import PokemonSprite from '../components/PokemonSprite.jsx';
import { BASE } from '../assetPath.js';
import { chapters } from '../data/guide';
import { pbaLeaders } from '../data/pba-leaders.js';
import demo from '../data/pue-demo.json' with { type: 'json' };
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
  const portrait = gymLeader?.pueStoryPortrait ?? versusPortraits[current.battleTrainerId];
  const portraitName = gymLeader?.pueStoryTrainerName || gymLeader?.name || current.trainerName;
  const demoEndIndex = chapters.findIndex(({ id }) => id === 8);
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
        A história principal jogável na demo {demo.version} termina em Vermilion, após a
        Insígnia do Trovão. As etapas seguintes descrevem a continuação presente nos scripts
        do jogo.
      </p>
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
            {portrait ? (
              <img
                className="chapter-trainer chapter-trainer-portrait"
                src={`${BASE}trainers/pue/versus/${portrait}`}
                alt={`Retrato de confronto de ${portraitName}`}
              />
            ) : current.trainerSheet ? (
              <span
                className="chapter-trainer chapter-trainer-sheet"
                role="img"
                aria-label={current.trainerName || 'Recruta da Equipe Rocket'}
                style={{ backgroundImage: `url("${BASE}trainers/pue/${current.trainer}.png")` }}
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
            {currentIndex > demoEndIndex && (
              <p className="info-note">Continuação nos arquivos do jogo, após o encerramento da demo {demo.version}.</p>
            )}
            <h3>O que fazer nesta etapa</h3>
            <ol className="step-list">
              {current.steps.map((s, i) => (
                <li key={s}>
                  <span>{i + 1}</span>
                  <p>{s}</p>
                </li>
              ))}
            </ol>
            <div className="beginner-tip">
              <span>
                <Sparkles size={18} /> DICA DE TREINADOR
              </span>
              <p>{current.tip}</p>
            </div>
            {current.id === 8 && (
              <div className="beginner-tip">
                <span><Sparkles size={18} /> BÔNUS DA DEMO {demo.version}</span>
                <p>
                  Ao sair do ginásio depois de vencer Lia, acompanhe a cena de encerramento.
                  Depois, procure Articuno {demo.articuno.place}.
                </p>
                <p>
                  Lapras e Dragonite podem ser emprestados por ₽{demo.mounts.cost}, durante
                  {' '}{demo.mounts.minutes} minutos. Procure Davi em Pallet, Bia em Pewter ou Marina
                  em Cerulean. Acima de uma mancha escura no lago de Cerulean, use a interação
                  de mergulho com Lapras.
                </p>
              </div>
            )}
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
