import { useMemo, useState } from 'react';
import { AlertTriangle, Dumbbell, Fish, Info, ShieldAlert, TrendingUp } from 'lucide-react';
import { typeColors, typeNames } from '../lib.js';
import TypeBadge from '../TypeBadge.jsx';
import { TRAINING_TABLES, TRAINING_TYPES, TRAINING_VERSION, rankTraining } from '../training.js';
import './TrainingPage.css';

// Locais de treinamento por tipo (#treino): ranking calculado das tabelas de
// encontros do jogo (src/data/pue-training.json, PUE 1.0.15). A métrica e as
// regras de honestidade estão em src/training.js e no texto da página.

const MODE_LABEL = {
  both: 'Todos os modos de encontro',
  visible: 'Encontros visíveis',
  swim: 'Nado',
  pesca: 'Pesca',
};

const PAGE_SIZE = 20;

const pct = (share) => `${Math.round(share * 100)}%`;
const level = (value) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const mult = (value) =>
  `×${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 }).replace(',0', '')}`;

function dangerLevel(share) {
  if (share >= 0.5) return 'alto';
  if (share >= 0.25) return 'médio';
  return 'baixo';
}

const DANGER_LABEL = { alto: 'Alto', médio: 'Médio', baixo: 'Baixo' };

function TypePicker({ label, value, onChange, allowNone }) {
  return (
    <div className="treino-picker">
      <span className="treino-picker-label">{label}</span>
      <div className="treino-type-row" role="group" aria-label={label}>
        {allowNone && (
          <button
            type="button"
            className={`treino-type-chip${value === null ? ' is-active' : ''}`}
            onClick={() => onChange(null)}
            aria-pressed={value === null}
          >
            Nenhum
          </button>
        )}
        {TRAINING_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            className={`treino-type-chip${value === type ? ' is-active' : ''}`}
            style={{ '--type-color': typeColors[type] || '#8b9490' }}
            onClick={() => onChange(type)}
            aria-pressed={value === type}
          >
            {typeNames[type] || type}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function TrainingPage({ onPokemon }) {
  const [type1, setType1] = useState('Rock');
  const [type2, setType2] = useState('Ground');
  const [shown, setShown] = useState(PAGE_SIZE);
  const combo = useMemo(() => [...new Set([type1, type2].filter(Boolean))], [type1, type2]);
  const ranking = useMemo(() => rankTraining(TRAINING_TABLES, combo), [combo]);
  const visible = ranking.slice(0, shown);

  const pickType1 = (type) => {
    setType1(type);
    if (type2 === type) setType2(null);
    setShown(PAGE_SIZE);
  };
  const pickType2 = (type) => {
    setType2(type === type1 ? null : type);
    setShown(PAGE_SIZE);
  };

  return (
    <section className="treino-page">
      <header className="treino-hero">
        <div className="treino-hero-copy">
          <span className="treino-kicker">
            <Dumbbell size={15} /> {`GUIA DE TREINO · PUE ${TRAINING_VERSION}`}
          </span>
          <h1>Locais de treinamento</h1>
          <p>
            Escolha o tipo do Pokémon que você quer treinar e veja{' '}
            <strong>onde ele rende mais experiência</strong>: o ranking cruza as tabelas de
            encontros do próprio jogo com a tabela de tipos e aponta os locais onde a maioria dos
            selvagens é fraca contra esse tipo — e em nível bom para valer a batalha.
          </p>
          <p className="treino-note">
            Exemplo: um Pokémon de <strong>Pedra e Terra</strong>, como o Rhyhorn, rende muito na
            Usina de Energia, onde tudo é Elétrico. E cuidado com o <strong>perigo</strong>: local
            cheio de Pokémon cujos tipos batem forte no seu pode ser armadilha, mesmo rendendo bem.
          </p>
        </div>
      </header>

      <div className="treino-controls">
        <TypePicker label="Tipo de quem treina" value={type1} onChange={pickType1} />
        <TypePicker label="Segundo tipo (opcional)" value={type2} onChange={pickType2} allowNone />
        <p className="treino-combo" role="status">
          {'Treinando um Pokémon do tipo '}
          <TypeBadge type={type1} />
          {type2 && (
            <>
              {' + '}
              <TypeBadge type={type2} />
            </>
          )}
        </p>
      </div>

      <h2 className="treino-h2">
        <TrendingUp size={19} /> Melhores locais
      </h2>
      <p className="treino-count" role="status">
        {`Mostrando ${visible.length} de ${ranking.length} locais`}
      </p>
      <ol className="treino-list">
        {visible.map((row, position) => (
          <li
            key={`${row.table.id}-${row.table.mode}-${row.table.rod ?? ''}`}
            className="treino-row"
          >
            <span className="treino-rank">{position + 1}</span>
            <div className="treino-row-main">
              <div className="treino-row-head">
                <strong className="treino-place">{row.table.place}</strong>
                <span className="treino-mode">
                  {row.table.mode === 'pesca' ? (
                    <>
                      <Fish size={13} /> {`Pesca · ${row.table.rod}`}
                    </>
                  ) : (
                    MODE_LABEL[row.table.mode] || row.table.mode
                  )}
                </span>
                {row.table.scalesWithParty && (
                  <span className="treino-scale">
                    <Info size={13} /> Nível acompanha a equipe
                  </span>
                )}
              </div>
              <div className="treino-stats">
                <span className="treino-stat">
                  Rendimento <strong>{row.index}</strong>
                  <span className="treino-bar" aria-hidden="true">
                    <span style={{ width: `${row.index}%` }} />
                  </span>
                </span>
                <span className="treino-stat">
                  Fracos contra o tipo <strong>{pct(row.weakShare)}</strong>
                </span>
                <span className="treino-stat">
                  Nível médio <strong>{level(row.avgLevel)}</strong>
                </span>
                <span className={`treino-stat treino-danger is-${dangerLevel(row.dangerShare)}`}>
                  <ShieldAlert size={14} />
                  Perigo <strong>{pct(row.dangerShare)}</strong> (
                  {DANGER_LABEL[dangerLevel(row.dangerShare)]})
                </span>
              </div>
              <ul className="treino-species">
                {row.species.slice(0, 4).map((entry) => (
                  <li key={entry.id}>
                    {onPokemon ? (
                      <button
                        type="button"
                        className="treino-species-chip"
                        onClick={() => onPokemon(entry.id)}
                      >
                        {entry.name} <span>{pct(entry.share)}</span>
                        <span
                          className={`treino-eff eff-${entry.eff >= 2 ? 'strong' : entry.eff < 1 ? 'weak' : 'even'}`}
                        >
                          {mult(entry.eff)}
                        </span>
                      </button>
                    ) : (
                      <span className="treino-species-chip">
                        {entry.name} <span>{pct(entry.share)}</span>
                        <span
                          className={`treino-eff eff-${entry.eff >= 2 ? 'strong' : entry.eff < 1 ? 'weak' : 'even'}`}
                        >
                          {mult(entry.eff)}
                        </span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
      {shown < ranking.length && (
        <button
          type="button"
          className="treino-more"
          onClick={() => setShown((value) => value + PAGE_SIZE)}
        >
          Mostrar mais locais
        </button>
      )}

      <h2 className="treino-h2">
        <Info size={19} /> Como o ranking é calculado
      </h2>
      <div className="treino-cards">
        <article className="treino-card">
          <h3>
            <TrendingUp size={16} /> Rendimento
          </h3>
          <p>
            Para cada local, somamos cada espécie selvagem: <strong>fatia na tabela</strong> ×{' '}
            <strong>eficácia</strong> do melhor ataque do seu tipo contra ela ×{' '}
            <strong>experiência base</strong> da espécie × <strong>nível médio</strong> dela. O
            melhor local vale 100 e os demais são proporcionais a ele.
          </p>
        </article>
        <article className="treino-card">
          <h3>
            <ShieldAlert size={16} /> Perigo
          </h3>
          <p>
            É a fatia dos encontros cuja espécie tem um tipo que bate{' '}
            <strong>super-efetivo (2× ou mais)</strong> no seu Pokémon. Perigo alto não apaga o
            rendimento — mas avisa onde o treino pode sair caro em poções e centro Pokémon.
          </p>
        </article>
        <article className="treino-card">
          <h3>
            <Fish size={16} /> Pesca conta como local
          </h3>
          <p>
            Cada zona de pesca entra com a tabela da <strong>vara</strong> (Velha, Boa ou Super):
            quem treina pescando enfrenta exatamente aquela tabela, então ela disputa o ranking com
            os locais de terra e de nado.
          </p>
        </article>
        <article className="treino-card">
          <h3>
            <AlertTriangle size={16} /> O que fica de fora
          </h3>
          <p>
            Encontros que só acontecem <strong>com chuva</strong> e o{' '}
            <strong>Ditto disfarçado</strong> não entram nas contas. Nos locais marcados com “nível
            acompanha a equipe”, o nível dos selvagens segue o seu Pokémon mais forte — o ranking
            usa a faixa de referência da tabela. Dia e noite dividem a mesma tabela aqui; a chance
            exata por período está na ficha de cada Pokémon.
          </p>
        </article>
      </div>

      <p className="treino-fonte">
        {`Dados conferidos nos arquivos do jogo (PUE ${TRAINING_VERSION}): tabelas de encontros, tabelas de pesca, tipos e experiência base de cada espécie.`}
      </p>
    </section>
  );
}
