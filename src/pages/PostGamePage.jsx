import { AlertTriangle, CheckCircle2, Circle, Crown, ExternalLink, Moon, Swords, Trophy } from 'lucide-react';
import { useSaved } from '../hooks/useSaved.js';
import {
  MANUAL_MARKS_KEY,
  POSTGAME_DATA,
  buildChecklist,
  postGameSaveInfo,
  sanitizeManualMarks,
} from '../postGame.js';
import './PostGamePage.css';

// Hub "Depois da Liga": junta o fim de jogo do PUE 1.0.11 num lugar só.
// A checklist é híbrida e rotulada: itens automáticos vêm do resumo do save
// (só leitura, 100% local); Bruno e Lance não têm marca no save e são
// marcação manual do jogador, guardada neste navegador — nunca no save.

const ESTADO_ROTULO = {
  feito: 'Feito',
  pendente: 'Pendente',
  parcial: 'Em andamento',
  'sem-save': 'Sem save',
  manual: 'Manual',
};

export default function PostGamePage({ saveResumo, navigate }) {
  const [manuais, setManuais] = useSaved(MANUAL_MARKS_KEY, {}, sanitizeManualMarks);
  const checklist = buildChecklist(saveResumo, manuais);
  const info = postGameSaveInfo(saveResumo);
  const campeao =
    saveResumo?.pos_jogo?.campeao?.hall_fama || saveResumo?.pos_jogo?.campeao?.league_champion;
  const santuario = POSTGAME_DATA.santuario;
  const salasById = new Map(santuario.salas.map((sala) => [sala.id, sala]));

  const toggleManual = (id) =>
    setManuais((old) => {
      const next = { ...sanitizeManualMarks(old) };
      if (next[id]) delete next[id];
      else next[id] = true;
      return next;
    });

  return (
    <section className="postgame-page">
      <header className="postgame-hero">
        <span className="postgame-kicker">
          <Trophy size={15} /> PÓS-JOGO · PUE {POSTGAME_DATA.versao}
        </span>
        <h1>Depois da Liga</h1>
        <p>
          Você virou campeão. E agora? Esta página junta tudo que o fim de jogo abre — evento,
          revanches, chefes e a dungeon nova — com uma checklist que lê o seu save onde o jogo
          guarda marca e aceita marcação manual onde ele não guarda.
        </p>
        <p className="postgame-spoiler">
          <AlertTriangle size={15} /> Aviso de spoiler: esta página inteira é sobre o fim do jogo.
        </p>
        {saveResumo ? (
          <p className="postgame-progress" role="status">
            {campeao ? (
              <>
                <Crown size={16} /> Seu save diz: <strong>você é campeão</strong> ·{' '}
              </>
            ) : null}
            Checklist: <strong>{checklist.feitos} de {checklist.total}</strong> itens feitos
            (save importado em{' '}
            {saveResumo.importado_em
              ? new Date(saveResumo.importado_em).toLocaleDateString('pt-BR')
              : 'data a informar'}
            ).
          </p>
        ) : (
          <p className="postgame-progress" role="status">
            Sem save importado: a página funciona como guia e a checklist fica só manual.{' '}
            <button type="button" className="postgame-link" onClick={() => navigate('trainer/personalizar')}>
              Importar meu save
            </button>{' '}
            para o PokéAtlas marcar os itens automáticos por você.
          </p>
        )}
      </header>

      <h2 className="postgame-h2">Checklist do pós-jogo</h2>
      <ul className="postgame-checklist">
        {checklist.items.map((item) => (
          <li key={item.id} className={`postgame-check is-${item.estado}`}>
            {item.tipo === 'manual' ? (
              <label className="postgame-check-main">
                <input
                  type="checkbox"
                  checked={item.estado === 'feito'}
                  onChange={() => toggleManual(item.id)}
                />
                <span className="postgame-check-label">{item.rotulo}</span>
              </label>
            ) : (
              <span className="postgame-check-main">
                {item.estado === 'feito' ? (
                  <CheckCircle2 size={19} aria-hidden="true" />
                ) : (
                  <Circle size={19} aria-hidden="true" />
                )}
                <span className="postgame-check-label">{item.rotulo}</span>
              </span>
            )}
            <span className="postgame-check-side">
              <span className={`postgame-badge is-${item.estado}`}>{ESTADO_ROTULO[item.estado]}</span>
              <span className="postgame-badge is-tipo">
                {item.tipo === 'auto' ? 'pelo seu save' : 'marcado por você'}
              </span>
            </span>
            <small className="postgame-check-detail">{item.detalhe}</small>
          </li>
        ))}
      </ul>
      <p className="postgame-note">
        Item <strong>pelo seu save</strong> é lido do resumo importado (o PokéAtlas nunca escreve
        no seu save). Item <strong>marcado por você</strong> fica guardado só neste navegador.
      </p>

      <h2 className="postgame-h2">O que abre no fim de jogo</h2>
      <div className="postgame-grid">
        {POSTGAME_DATA.itens.map((item) => (
          <article key={item.id} className="postgame-card">
            <h3>{item.titulo}</h3>
            <p className="postgame-card-req">
              <strong>Exige:</strong> {item.requisito}
            </p>
            <p className="postgame-card-local">
              <strong>Onde:</strong> {item.local}
            </p>
            <p>{item.resumo}</p>
            {item.id === 'revanches' && info ? (
              <p className="postgame-card-save">
                No seu save: revanche registrada com{' '}
                <strong>{info.revanchesTreinadores} treinador(es)</strong>
                {info.liaEspecial
                  ? '; a revanche especial da Lia já foi vencida.'
                  : '; a revanche especial da Lia ainda não aparece.'}{' '}
                O degrau exato de cada treinador não é mostrado porque o save não o confirma.
              </p>
            ) : null}
            {item.id === 'liga-torneio' && info ? (
              <p className="postgame-card-save">
                No seu save: <strong>{info.ligaEdicoes ?? 0} inscrição(ões)</strong> em edições do
                torneio (o jogo conta inscrições, não títulos).
              </p>
            ) : null}
            {item.id === 'mewtwo' && info?.mewtwoNoTime ? (
              <p className="postgame-card-save">Reforço do seu save: o Mewtwo está na sua Pokédex de capturados.</p>
            ) : null}
            {item.link ? (
              <a className="postgame-card-link" href={item.link.hash}>
                {item.link.rotulo} <ExternalLink size={13} />
              </a>
            ) : null}
          </article>
        ))}
      </div>

      <h2 className="postgame-h2">
        <Moon size={19} /> Guia rápido do Santuário Lunar
      </h2>
      <p className="postgame-note">
        {santuario.entrada} Nível base da dungeon: {santuario.nivelBase}. {santuario.repeticao}
      </p>
      <div className="postgame-grid">
        {santuario.salas.map((sala) => (
          <article key={sala.id} className="postgame-card">
            <h3>
              {sala.nome} <small>· {sala.nomeEn}</small>
            </h3>
            <p>{sala.nota}</p>
          </article>
        ))}
      </div>
      <h3 className="postgame-h3">
        <Swords size={16} /> Ondas por sala
      </h3>
      <ul className="postgame-waves">
        {santuario.ondas.map((grupo) => (
          <li key={grupo.sala}>
            <strong>{salasById.get(grupo.sala)?.nome ?? grupo.sala}:</strong>{' '}
            {grupo.ondas.map((onda, i) => `Onda ${i + 1}: ${onda.join(', ')}`).join(' · ')}
          </li>
        ))}
      </ul>
      <article className="postgame-card postgame-boss">
        <h3>
          {santuario.chefe.nome} · nv. {santuario.chefe.nivel}
        </h3>
        <p>{santuario.chefe.regras}</p>
        <p>
          <strong>Baú do chefe:</strong> {santuario.chefe.bau}
        </p>
      </article>
    </section>
  );
}
