import { pokemonById } from '../pokedex.js';
import PokemonSprite from '../components/PokemonSprite.jsx';
import { BASE } from '../assetPath.js';
import { chapters } from '../data/guide';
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
  const current = chapters.find((c) => c.id === chapter) || chapters[0];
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
          {chapters.map((c) => (
            <button
              className={`${chapter === c.id ? 'active' : ''} ${progress.includes(c.id) ? 'completed' : ''}`}
              key={c.id}
              onClick={() => setChapter(c.id)}
            >
              <span className="chapter-number">
                {progress.includes(c.id) ? <Check size={15} /> : String(c.id).padStart(2, '0')}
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
                ETAPA {pad(current.id)} · {current.tag.toUpperCase()}
              </span>
              <h2>{current.title}</h2>
              <p>
                <MapPin size={14} />
                {current.area}
              </p>
            </div>
            {current.trainerSheet ? (
              <span
                className="chapter-trainer chapter-trainer-sheet"
                role="img"
                aria-label="Recruta da Equipe Rocket"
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
              <button disabled={chapter === 1} onClick={() => setChapter((c) => c - 1)}>
                <ChevronLeft size={16} /> Etapa anterior
              </button>
              <button
                disabled={chapter === chapters.length}
                onClick={() => setChapter((c) => c + 1)}
              >
                Próxima etapa <ChevronRight size={16} />
              </button>
            </div>
            <p className="source-note">
              <Info size={14} />
              Baseado em 01_historia.pdf, extraído dos arquivos do jogo. As cenas podem depender de
              escolhas, flags e progresso; a fonte não detalha todas as ações ou a continuação.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
