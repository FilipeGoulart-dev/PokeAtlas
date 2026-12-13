import React, { useId, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  Compass,
  Egg,
  Map,
  Moon,
  Shield,
  Sparkles,
  Sun,
  Swords,
} from 'lucide-react';
import { BASE } from './assetPath.js';
import { dexCount, pokemonById } from './pokedex.js';
import PokemonSprite from './components/PokemonSprite.jsx';
import {
  TRAINER_NAME_LIMIT,
  cleanTrainerName,
  resolveTrainerProfile,
  trainerAvatarPath,
  trainerAvatars,
} from './trainerProfile.js';
import './onboarding.css';

function PokeballMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="#fff" stroke="currentColor" strokeWidth="2.2" />
      <path d="M2 16a14 14 0 0 1 28 0Z" fill="#e97850" />
      <path d="M2 16h28" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="16" cy="16" r="4.3" fill="#fff" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

const GUIDE_FEATURES = [
  {
    id: 'pokedex',
    title: `Pokédex nacional (${dexCount} Pokémon)`,
    description:
      'Pesquise por nome ou número nas nove gerações. Veja atributos, tipos, evoluções e golpes, monte sua equipe e registre capturas e favoritos.',
    cta: 'Explorar a Pokédex',
    Icon: BookOpen,
  },
  {
    id: 'map',
    title: 'Mapa Interativo em 2D e 3D',
    description:
      'Consulte os encontros dos jogos oficiais por Pokémon e região ou veja o mapa de Kanto com os dados separados de Battle Advanced e Coop.',
    cta: 'Abrir o mapa de encontros',
    Icon: Map,
  },
  {
    id: 'guide',
    title: 'Guia da Jornada Passo a Passo',
    description:
      'Siga as 12 etapas da aventura desde Pallet Town até a Liga Pokémon, marcando cada capítulo concluído para acompanhar seu progresso.',
    cta: 'Ver o Guia da Jornada',
    Icon: Compass,
  },
  {
    id: 'leaders',
    title: 'Líderes, Liga Pokémon e Rival',
    description:
      'Prepare sua equipe estudando os Pokémon, níveis e pontos fracos dos 8 Líderes de Ginásio, da Elite Four, do seu Rival e da Equipe Rocket.',
    cta: 'Conhecer os Líderes',
    Icon: Shield,
  },
  {
    id: 'moves',
    title: 'Catálogos de Golpes e Itens',
    description:
      'Pesquise rapidamente os 155 golpes e 78 itens da 1ª geração, filtrando por tipo, categoria, Máquinas Técnicas (MTs), preços e formas de obtenção.',
    cta: 'Consultar Golpes e Itens',
    Icon: Swords,
  },
  {
    id: 'breeding',
    title: 'Simulador de PokeCriação',
    description:
      'Escolha o Pokémon que vai para a Creche do PUE e confira a espécie do ovo e as chances de herdar cada IV.',
    cta: 'Testar a PokeCriação',
    Icon: Egg,
  },
];

export default function WelcomeOnboarding({
  profile,
  dark,
  onToggleDark,
  onSaveProfile,
  onComplete,
}) {
  const [step, setStep] = useState('welcome');
  const [name, setName] = useState(profile.name);
  const [avatarId, setAvatarId] = useState(profile.avatar.id);
  const [error, setError] = useState('');
  const uid = useId();

  const preview = resolveTrainerProfile(name, avatarId);

  const handleContinueToTour = (event) => {
    event.preventDefault();
    const cleaned = cleanTrainerName(name);
    if (!cleaned) {
      setError('Digite um nome para o seu treinador.');
      event.currentTarget.elements.trainerName?.focus();
      return;
    }
    onSaveProfile(cleaned, preview.avatar.id);
    setStep('tour');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSkip = () => {
    const cleaned = cleanTrainerName(name);
    if (cleaned) {
      onSaveProfile(cleaned, preview.avatar.id);
    }
    onComplete();
  };

  return (
    <div className="onboarding-shell" data-testid="welcome-onboarding">
      <header className="onboarding-topbar">
        <div className="onboarding-brand">
          <span className="brand-mark">
            <PokeballMark size={28} />
          </span>
          <span>
            Poké<span className="brand-light">Atlas</span>
            <small>BATTLE ADVANCED</small>
          </span>
        </div>

        <div className="onboarding-steps-indicator" aria-label="Etapas de boas-vindas">
          <span className={`onboarding-step-pill ${step === 'welcome' ? 'active' : 'done'}`}>
            {step === 'tour' ? <Check size={13} /> : '1.'} Boas-vindas e Perfil
          </span>
          <span className={`onboarding-step-pill ${step === 'tour' ? 'active' : ''}`}>
            2. O que fazer no guia
          </span>
        </div>

        <div className="onboarding-top-actions">
          <button
            type="button"
            className="icon-button theme-toggle"
            onClick={onToggleDark}
            aria-label={dark ? 'Ativar tema claro' : 'Ativar tema escuro'}
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button type="button" className="onboarding-skip-btn" onClick={handleSkip}>
            Pular introdução
          </button>
        </div>
      </header>

      <main className="onboarding-main">
        {step === 'welcome' ? (
          <section
            className="onboarding-welcome-grid"
            aria-labelledby={`${uid}-welcome-heading`}
            data-testid="onboarding-step-welcome"
          >
            <div className="onboarding-hero-card">
              <div>
                <div className="onboarding-eyebrow">PASSO 1 DE 2 · SUA JORNADA COMEÇA AQUI</div>
                <h1 id={`${uid}-welcome-heading`}>Boas-vindas ao PokéAtlas!</h1>
                <p className="onboarding-lead">
                  Este é o seu atlas interativo para explorar cada cidade, rota, captura, ginásio e
                  cruzamento de Pokémon Battle Advanced. Antes de começar, personalize seu nome e
                  escolha o avatar que acompanhará a sua jornada.
                </p>
              </div>

              <div>
                <div className="trainer-preview" style={{ margin: '0 0 16px' }}>
                  <span className="trainer-preview-sprite">
                    <img
                      src={trainerAvatarPath(preview.avatar)}
                      alt={`Avatar: ${preview.avatar.name}`}
                    />
                  </span>
                  <span>
                    <small>PRÉVIA DO SEU PERFIL</small>
                    <strong>Olá, {preview.name}!</strong>
                    <span>Pokédex nacional · {dexCount} Pokémon</span>
                  </span>
                </div>

                <div className="onboarding-oak-stage">
                  <span className="onboarding-oak-sprite">
                    <img src={`${BASE}trainers/oak.png`} alt="Professor Oak" />
                  </span>
                  <div className="onboarding-oak-quote">
                    <strong>Um mundo de descobertas espera por você!</strong>
                    <p>
                      Todo o seu progresso, favoritos e preferências ficam salvos diretamente neste
                      navegador, sem precisar criar conta.
                    </p>
                    <div className="onboarding-starters-row">
                      {[1, 4, 7].map((id) => (
                        <span key={id} className="onboarding-starter-chip">
                          <PokemonSprite id={id} />
                          {pokemonById[id].name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <form className="onboarding-form-card" onSubmit={handleContinueToTour} noValidate>
              <h2>Personalize seu treinador</h2>
              <p className="onboarding-sub">
                Você poderá alterar seu nome e avatar a qualquer momento no topo do guia.
              </p>

              <label className="trainer-name-label" htmlFor={`${uid}-name`}>
                Nome do treinador{' '}
                <small>
                  {name.length}/{TRAINER_NAME_LIMIT}
                </small>
              </label>
              <input
                className="trainer-name-input"
                id={`${uid}-name`}
                name="trainerName"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                maxLength={TRAINER_NAME_LIMIT}
                autoComplete="nickname"
                spellCheck={false}
                placeholder="Ex.: Red, Leaf, Treinador..."
                aria-invalid={!!error}
                aria-describedby={`${uid}-hint${error ? ` ${uid}-error` : ''}`}
                required
              />
              <p id={`${uid}-hint`} className="trainer-name-hint">
                Até {TRAINER_NAME_LIMIT} caracteres. Acentos são bem-vindos.
              </p>
              {error && (
                <p id={`${uid}-error`} role="alert" className="trainer-name-error">
                  {error}
                </p>
              )}

              <fieldset className="trainer-avatar-fieldset">
                <legend>Escolha seu avatar</legend>
                <p className="onboarding-sub" style={{ marginTop: 6, marginBottom: 12 }}>
                  Sprites clássicos de Kanto para representar você na jornada.
                </p>
                <div className="trainer-avatar-grid">
                  {trainerAvatars.map((avatar) => (
                    <label
                      className={`trainer-avatar-option ${avatarId === avatar.id ? 'selected' : ''}`}
                      key={avatar.id}
                    >
                      <input
                        type="radio"
                        name="trainerAvatar"
                        value={avatar.id}
                        checked={avatarId === avatar.id}
                        onChange={() => setAvatarId(avatar.id)}
                      />
                      <span className="trainer-avatar-tile">
                        <img src={trainerAvatarPath(avatar)} alt="" loading="lazy" />
                        <span>{avatar.name}</span>
                        {avatarId === avatar.id && (
                          <Check size={13} className="trainer-avatar-check" aria-hidden="true" />
                        )}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="onboarding-actions-row">
                <button type="button" className="onboarding-secondary-btn" onClick={handleSkip}>
                  Manter padrão e pular
                </button>
                <button type="submit" className="onboarding-cta-btn">
                  Continuar <ArrowRight size={16} />
                </button>
              </div>
            </form>
          </section>
        ) : (
          <section
            className="onboarding-tour-wrap"
            aria-labelledby={`${uid}-tour-heading`}
            data-testid="onboarding-step-tour"
          >
            <div className="onboarding-tour-head">
              <div>
                <div className="onboarding-eyebrow">PASSO 2 DE 2 · CONHEÇA OS RECURSOS</div>
                <h1 id={`${uid}-tour-heading`}>
                  Tudo pronto, {preview.name}! Veja o que você pode fazer aqui no guia.
                </h1>
                <p className="onboarding-lead">
                  Explore todas as ferramentas do PokéAtlas pelo menu lateral ou escolha por onde
                  deseja começar agora:
                </p>
              </div>

              <div className="onboarding-tour-trainer-badge">
                <img
                  src={trainerAvatarPath(preview.avatar)}
                  alt={`Avatar: ${preview.avatar.name}`}
                />
                <div>
                  <strong>{preview.name}</strong>
                  <small>Perfil configurado · PokéAtlas</small>
                </div>
              </div>
            </div>

            <div className="onboarding-features-grid">
              {GUIDE_FEATURES.map(({ id, title, description, cta, Icon }) => (
                <article key={id} className="onboarding-feature-card">
                  <div>
                    <span className="onboarding-feature-icon">
                      <Icon size={19} />
                    </span>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                  <button
                    type="button"
                    className="onboarding-feature-link"
                    onClick={() => onComplete(id)}
                  >
                    {cta} <ArrowRight size={12} />
                  </button>
                </article>
              ))}
            </div>

            <div className="onboarding-actions-row" style={{ marginTop: 26 }}>
              <button
                type="button"
                className="onboarding-secondary-btn"
                onClick={() => setStep('welcome')}
              >
                <ChevronLeft size={16} /> Voltar ao perfil
              </button>
              <button type="button" className="onboarding-cta-btn" onClick={() => onComplete()}>
                <Sparkles size={15} /> Começar minha jornada <ArrowRight size={16} />
              </button>
            </div>
          </section>
        )}
      </main>
      <footer className="onboarding-footer">
        <span>
          Criado por{' '}
          <a href="https://github.com/FilipeGoulart-dev" target="_blank" rel="noreferrer">
            Filipe Goulart (@FilipeGoulart-dev)
          </a>
        </span>
        <span>
          <a
            href="https://github.com/FilipeGoulart-dev/PokedexBattleAdvanced"
            target="_blank"
            rel="noreferrer"
          >
            Repositório GitHub
          </a>{' '}
          · Projeto independente de fã
        </span>
      </footer>
    </div>
  );
}
