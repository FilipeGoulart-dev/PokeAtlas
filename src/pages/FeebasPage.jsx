import { useState } from 'react';
import { ArrowRight, CheckCircle2, ExternalLink, Fish, MapPin, RotateCcw } from 'lucide-react';
import { useSaved } from '../hooks/useSaved.js';
import {
  FEEBAS_GAMES,
  initialFeebasProgress,
  missedFeebasChance,
  sanitizeFeebasProgress,
} from '../feebas.js';
import { pokemonSprite, useSpriteFallback } from '../pokemonSprites.js';
import { getStoredLang } from '../i18n.js';
import './FeebasPage.css';

const EXTERNAL_CALCULATOR = 'https://pokestats.gg/feebas-tile-calculator';

export default function FeebasPage() {
  // TEXTAREA é tag pulada pelo observador de idioma (nem o placeholder é
  // traduzido): o texto da dica é escolhido aqui conforme o idioma.
  const [lang] = useState(() => getStoredLang());
  const [gameId, setGameId] = useSaved('pokeatlas-feebas-game', 'emerald');
  const [saved, setSaved] = useSaved('pokeatlas-feebas-progress', {});
  const [checklist, setChecklist] = useState({});
  const game = FEEBAS_GAMES.find((item) => item.id === gameId) || FEEBAS_GAMES[0];
  const progress = sanitizeFeebasProgress(saved?.[game.id], game.limit);
  const hoenn = game.region === 'hoenn';
  const remake = game.region === 'remake';
  const update = (changes) =>
    setSaved((old) => ({
      ...old,
      [game.id]: sanitizeFeebasProgress({ ...progress, ...changes }, game.limit),
    }));
  const reset = () => {
    if (
      window.confirm(
        `Apagar o diário de busca de ${game.name}? As anotações deste jogo também serão apagadas.`,
      )
    ) {
      update(initialFeebasProgress());
    }
  };
  const steps = hoenn
    ? [
        [
          'Prepare a viagem',
          'Leve Surf e uma vara de pesca. Qualquer vara pode fisgar Feebas; Waterfall permite alcançar a parte acima da cachoeira.',
        ],
        [
          'Confira a frase em Dewford',
          'Anote a frase dita pelo garoto perto do Centro Pokémon. Alterar a frase ou misturar registros pode mudar os pontos.',
        ],
        [
          'Vá até a Rota 119',
          'Fique ao lado do quadrado de água, olhe para ele e pesque. O jogo verifica o quadrado à sua frente.',
        ],
      ]
    : [
        [
          'Anote os números da loteria',
          'Em Jubilife TV, registre os números de dois dias consecutivos. Um único número não determina os pontos com segurança.',
        ],
        [
          'Alcance o lago do Monte Coronet',
          'Entre pela Rota 211 e desça ao lago no subsolo. Leve Surf, Rock Smash e Strength; Defog ajuda na visibilidade.',
        ],
        [
          'Pesque antes da meia-noite',
          'Fique ao lado do quadrado de água, olhe para ele e pesque. Os pontos mudam diariamente.',
        ],
      ];
  return (
    <section className="feebas-page">
      <div className="feebas-hero">
        <div className="feebas-hero-copy">
          <span className="feebas-kicker">GUIA DE PESCA · FEEBAS</span>
          <h1>
            Uma busca, <em>um ponto de cada vez.</em>
          </h1>
          <p>
            Prepare sua jornada e acompanhe sua busca pelo peixe mais esquivo das águas de Hoenn e
            Sinnoh.
          </p>
          <button type="button" className="feebas-hero-link" onClick={() => document.getElementById('feebas-plano')?.scrollIntoView({ block: 'start' })}>
            Começar a busca <ArrowRight size={16} />
          </button>
        </div>
        <div className="feebas-hero-art">
          <span className="feebas-hero-ring" />
          <img
            src={pokemonSprite(349, true)}
            onError={(e) => useSpriteFallback(e, 349, true)}
            alt="Feebas"
          />
          <span className="feebas-dex">
            #0349 <b>FEEBAS</b>
          </span>
        </div>
      </div>
      <div id="feebas-plano" className="feebas-heading">
        <div>
          <span className="feebas-overline">SEU PLANO DE BUSCA</span>
          <h2>Onde você vai pescar?</h2>
          <p>Selecione seu jogo para ver as instruções corretas.</p>
        </div>
        <label className="feebas-game-label">
          JOGO
          <select
            aria-label="Jogo para encontrar Feebas"
            value={game.id}
            onChange={(e) => {
              setGameId(e.target.value);
              setChecklist({});
            }}
          >
            {FEEBAS_GAMES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="feebas-content-grid">
        <div className="feebas-primary-column">
          <div className="feebas-location">
            <MapPin size={19} />
            <div>
              <small>LOCAL DE PESCA</small>
              <strong>{hoenn ? 'Rota 119 · Hoenn' : 'Monte Coronet · Sinnoh'}</strong>
            </div>
            <span>{hoenn ? 'até 6 pontos' : '4 pontos por dia'}</span>
          </div>
          <section className="feebas-card">
            <div className="feebas-card-head">
              <div>
                <span className="feebas-overline">ANTES DE LANÇAR A VARA</span>
                <h3>Prepare-se para a busca</h3>
              </div>
              <span className="feebas-step-count">
                {Object.values(checklist).filter(Boolean).length} / 3
              </span>
            </div>
            <div className="feebas-steps">
              {steps.map(([title, description], index) => (
                <label className="feebas-step" key={title}>
                  <input
                    type="checkbox"
                    checked={!!checklist[index]}
                    onChange={(e) => setChecklist((old) => ({ ...old, [index]: e.target.checked }))}
                  />
                  <span className="feebas-check">
                    <CheckCircle2 size={19} />
                  </span>
                  <span>
                    <b>{title}</b>
                    <small>{description}</small>
                  </span>
                </label>
              ))}
            </div>
            {remake && (
              <p className="feebas-alert">
                Nos remakes, atualize para a versão 1.1.3 ou posterior e use números de dias
                consecutivos sem alterar o relógio do console.
              </p>
            )}
          </section>
          <section className="feebas-card">
            <div className="feebas-card-head">
              <div>
                <span className="feebas-overline">ANOTAÇÕES DO JOGO</span>
                <h3>Guarde seus dados</h3>
              </div>
              <span className="feebas-local">SALVO NESTE NAVEGADOR</span>
            </div>
            <p className="feebas-muted">
              Estas informações são apenas anotações locais. Elas não calculam os pontos nem são
              enviadas à ferramenta externa.
            </p>
            <div className="feebas-input-grid">
              {hoenn ? (
                <>
                  <label>
                    Frase atual em Dewford
                    <input
                      value={progress.phrase}
                      onChange={(e) => update({ phrase: e.target.value })}
                      maxLength={80}
                      placeholder="As duas palavras da frase"
                    />
                  </label>
                  <label>
                    Trainer ID (opcional)
                    <input
                      inputMode="numeric"
                      value={progress.trainer}
                      onChange={(e) => update({ trainer: e.target.value })}
                      maxLength={5}
                      placeholder="Ex.: 12345"
                    />
                  </label>
                </>
              ) : (
                <>
                  <label>
                    Número de ontem
                    <input
                      inputMode="numeric"
                      value={progress.yesterday}
                      onChange={(e) => update({ yesterday: e.target.value })}
                      maxLength={5}
                      placeholder="Ex.: 06538"
                    />
                  </label>
                  <label>
                    Número de hoje
                    <input
                      inputMode="numeric"
                      value={progress.today}
                      onChange={(e) => update({ today: e.target.value })}
                      maxLength={5}
                      placeholder="Ex.: 05147"
                    />
                  </label>
                </>
              )}
            </div>
            <label className="feebas-notes">
              Observações
              <textarea
                value={progress.notes}
                onChange={(e) => update({ notes: e.target.value })}
                maxLength={500}
                placeholder={
                  lang === 'en'
                    ? 'Write down spots, landmarks or the path you have already covered…'
                    : 'Anote pontos, referências ou o caminho que já percorreu…'
                }
                rows={3}
              />
            </label>
          </section>
        </div>
        <aside className="feebas-side-column">
          <section className="feebas-card feebas-tracker">
            <span className="feebas-overline">DIÁRIO DE PESCA</span>
            <h3>Acompanhe a varredura</h3>
            <p className="feebas-muted">
              Numere os pontos na ordem que você escolher. Este número é apenas uma referência
              pessoal, não uma coordenada do jogo.
            </p>
            <div className="feebas-number">
              <small>PONTO ATUAL</small>
              <strong>{String(progress.tile).padStart(3, '0')}</strong>
              <span>de até {game.limit} pontos</span>
            </div>
            <div className="feebas-counter">
              <span>
                Peixes fisgados neste ponto<small>Conte peixes, não lançamentos sem fisgada.</small>
              </span>
              <div>
                <button
                  type="button"
                  aria-label="Diminuir peixes fisgados"
                  onClick={() => update({ hooked: progress.hooked - 1 })}
                >
                  −
                </button>
                <b aria-live="polite">{progress.hooked}</b>
                <button
                  type="button"
                  aria-label="Adicionar peixe fisgado"
                  onClick={() => update({ hooked: progress.hooked + 1 })}
                >
                  +
                </button>
              </div>
            </div>
            <p className="feebas-probability">
              Se este for um ponto de Feebas e cada peixe tiver chance de 50%:{' '}
              <b>
                {(missedFeebasChance(progress.hooked) * 100).toLocaleString('pt-BR', {
                  maximumFractionDigits: 2,
                })}
                %
              </b>{' '}
              de não ter encontrado após {progress.hooked} peixe(s).
            </p>
            <button
              type="button"
              className="feebas-next"
              onClick={() =>
                update({
                  tile: Math.min(game.limit, progress.tile + 1),
                  checked: Math.min(game.limit, progress.checked + 1),
                  finished: progress.tile === game.limit,
                  hooked: 0,
                })
              }
              disabled={progress.finished}
            >
              {progress.finished ? 'Varredura concluída' : 'Marcar como testado e avançar'}{' '}
              <ArrowRight size={16} />
            </button>
            <p className="feebas-checked">{progress.checked} ponto(s) marcado(s) como testado(s)</p>
            <div className="feebas-tracker-actions">
              <button
                type="button"
                disabled={progress.tile <= 1 && !progress.finished}
                onClick={() =>
                  update({
                    tile: progress.finished ? progress.tile : progress.tile - 1,
                    checked: Math.max(0, progress.checked - 1),
                    finished: false,
                    hooked: 0,
                  })
                }
              >
                Voltar um ponto
              </button>
              <button type="button" onClick={reset}>
                <RotateCcw size={13} /> Reiniciar diário
              </button>
            </div>
          </section>
          <section className="feebas-card feebas-point-log">
            <h3>Pontos da varredura</h3>
            <p className="feebas-muted"><strong>Atual</strong> é o ponto em teste. <strong>Testado</strong> registra a ordem do diário.</p>
            {progress.checked ? (
              <>
                <ol start={Math.max(1, progress.checked - 11)}>
                  {Array.from({ length: Math.min(12, progress.checked) }, (_, i) => {
                    const point = Math.max(1, progress.checked - 11) + i;
                    return <li key={point}>Ponto {String(point).padStart(3, '0')} <span>Testado</span></li>;
                  })}
                </ol>
                {progress.checked > 12 && <p className="feebas-muted">Pontos 1 a {progress.checked - 12} também foram testados.</p>}
              </>
            ) : <p className="feebas-muted">Ainda não há pontos testados.</p>}
            {!progress.finished && <p className="feebas-point-current">Ponto {String(progress.tile).padStart(3, '0')} <strong>Atual</strong></p>}
          </section>
          <section className="feebas-help">
            <Fish size={20} />
            <div>
              <h3>Precisa dos pontos exatos?</h3>
              <p>
                O cálculo de coordenadas ainda não está implementado aqui. Use a ferramenta externa
                e teste os resultados no jogo.
              </p>
              <a href={EXTERNAL_CALCULATOR} target="_blank" rel="noreferrer">
                Abrir calculadora PokeStats <ExternalLink size={14} />
              </a>
              <small>
                Ela abre em outra aba; suas anotações não são compartilhadas automaticamente.
                Confira a política do site antes de enviar um save.
              </small>
            </div>
          </section>
        </aside>
      </div>
      <div className="feebas-footer-note">
        <strong>Uma dica para cada estratégia.</strong>{' '}
        {hoenn
          ? 'Para uma varredura rápida, fisgue um peixe por ponto e repita a rota se não encontrar. Para testar um ponto candidato com mais segurança, fisgue vários peixes antes de seguir.'
          : 'Uma varredura completa precisa terminar antes da meia-noite. Uma Good Rod ou Super Rod reduz os lançamentos sem fisgada; evite liderar com Intimidate ou Keen Eye em nível 25 ou superior.'}{' '}
        <a href={EXTERNAL_CALCULATOR} target="_blank" rel="noreferrer">
          Fonte: guia PokeStats <ExternalLink size={12} />
        </a>
      </div>
    </section>
  );
}
