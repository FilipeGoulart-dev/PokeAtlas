import { useMemo, useState } from 'react';
import { BookOpen, Eye, EyeOff, MapPin, Search, Sparkles, VenetianMask } from 'lucide-react';
import { pokemonSprite, useSpriteFallback } from '../pokemonSprites.js';
import {
  CAES,
  DITTO_MECANICA,
  DITTO_VERSION,
  INEDITAS,
  PERIODO_LABEL,
  ZONAS_DIRETAS,
  ZONAS_FURTIVAS,
  levelLabel,
  searchIneditas,
} from '../ditto.js';
import './DittoPage.css';

// Guia curto do Ditto disfarçado (#ditto): mecânica minerada na 1.0.11 e
// revalidada na 1.0.15 (dados idênticos; cão lendário com nível oculto e
// fuga novos na 1.0.15), de data/pue_ditto.json, das tabelas de encontros
// e de arena_advanced/ditto.gd.
// Os detalhes completos da análise estão no cabeçalho de src/ditto.js.

export default function DittoPage({ onPokemon }) {
  const [busca, setBusca] = useState('');
  const ineditas = useMemo(() => searchIneditas(busca), [busca]);

  return (
    <section className="ditto-page">
      <header className="ditto-hero">
        <div className="ditto-hero-copy">
          <span className="ditto-kicker">
            <VenetianMask size={15} /> {`CURIOSIDADE · PUE ${DITTO_VERSION}`}
          </span>
          <h1>Ditto disfarçado</h1>
          <p>
            No Pokémon Ultimate Evolved, <strong>todo Ditto selvagem nasce disfarçado</strong> de
            outra espécie — e só vira Ditto quando é <strong>capturado ou desmaia</strong>. Ele luta
            a luta inteira com os tipos, os golpes e os atributos do disfarce (menos o HP), e o nome
            que você vê no mapa e na batalha é o do disfarce.
          </p>
          <p className="ditto-note">
            Este guia junta onde ele se esconde, quais disfarces ele pode usar e o único sinal que
            pode entregar o segredo.
          </p>
          {onPokemon && (
            <button type="button" className="ditto-ficha-link" onClick={() => onPokemon(132)}>
              <BookOpen size={16} /> Abrir a ficha do Ditto na Pokédex
            </button>
          )}
        </div>
        <div className="ditto-hero-art" aria-hidden="true">
          <img
            src={pokemonSprite(132, true)}
            onError={(e) => useSpriteFallback(e, 132, true)}
            alt=""
          />
          <span className="ditto-dex">
            #0132 <b>DITTO</b>
          </span>
        </div>
      </header>

      <h2 className="ditto-h2">
        <Eye size={19} /> Como funciona
      </h2>
      <div className="ditto-cards">
        <article className="ditto-card">
          <h3>
            <VenetianMask size={16} /> Nasce disfarçado
          </h3>
          <p>
            O disfarce vale para tudo que você enxerga: sprite, nome, tipos e golpes. A Pokédex
            também só registra o Ditto como visto quando o disfarce cai — antes disso, ela mostra a
            espécie do disfarce.
          </p>
        </article>
        <article className="ditto-card">
          <h3>
            <EyeOff size={16} /> Sem pista — quase
          </h3>
          <p>
            Nada no comportamento denuncia o disfarce — a não ser o cão lendário, na última faixa
            abaixo. A exceção visual:{' '}
            <strong>
              {Math.round(DITTO_MECANICA.shinyFalso * 100)}% dos disfarçados têm a cor de um shiny,
              mas sem o brilho
            </strong>{' '}
            de shiny. Viu um “shiny” que não brilhou ao aparecer? Pode ser um Ditto. Um Ditto shiny
            de verdade, por outro lado, brilha normalmente — com a paleta shiny do disfarce.
          </p>
        </article>
        <article className="ditto-card">
          <h3>
            <Sparkles size={16} /> A revelação
          </h3>
          <p>
            Na captura ou no desmaio, o disfarce cai num puf rosa e o jogo avisa:{' '}
            <strong>“Era um Ditto!”</strong>. Só nesse momento o Ditto entra como visto na sua
            Pokédex.
          </p>
        </article>
      </div>

      <h2 className="ditto-h2">
        <VenetianMask size={19} /> As três faixas do disfarce
      </h2>
      <div className="ditto-cards">
        <article className="ditto-card">
          <p className="ditto-faixa-peso">{DITTO_MECANICA.faixaLocal}%</p>
          <h3>Disfarce local</h3>
          <p>
            Uma espécie da mesma área e do mesmo horário em que você está — o disfarce mais comum e
            o mais difícil de desconfiar.
          </p>
        </article>
        <article className="ditto-card">
          <p className="ditto-faixa-peso">{DITTO_MECANICA.faixaInedita}%</p>
          <h3>Espécie inédita</h3>
          <p>
            {`Uma das ${INEDITAS.length} espécies que não aparecem de nenhum outro jeito no jogo (lista completa abaixo). Se você encontrar um Pokémon que não deveria existir neste mundo, já sabe: é um Ditto.`}
          </p>
        </article>
        <article className="ditto-card">
          <p className="ditto-faixa-peso">{DITTO_MECANICA.faixaCao}%</p>
          <h3>Cão lendário</h3>
          <p>
            {CAES.join(', ')} — os únicos lendários que viram disfarce. Só um pode estar vivo por
            vez, e em vez de ficar na área onde nasceu, ele <strong>anda pelo mapa inteiro</strong>,
            de zona em zona. Ele se entrega em dois sinais: o nível aparece como{' '}
            <strong>“??”</strong> na placa, na inspeção e na luta, e ele é <strong>arisco</strong> —
            se você chega perto, ele encara, solta o grito e foge em arrancadas mais rápidas que a
            sua corrida (chegar andando deixa você se aproximar mais do que vir correndo ou
            montado). Depois de quatro arrancadas seguidas, ele cansa e para por alguns segundos: é
            a hora de alcançar. Encurralado, sem ter para onde fugir, ele também para — e nunca se
            afasta muito do mato da zona onde nasceu.
          </p>
        </article>
      </div>

      <h2 className="ditto-h2">
        <MapPin size={19} /> Onde ele se esconde
      </h2>
      <div className="ditto-zone-block">
        <h3>{`O Ditto furtivo — ${ZONAS_FURTIVAS.length} áreas`}</h3>
        <p>
          Nessas áreas, qualquer Pokémon selvagem de terra que aparece tem{' '}
          <strong>
            {(DITTO_MECANICA.chanceFurtiva * 100).toLocaleString('pt-BR')}% de chance de ser um
            Ditto disfarçado dele mesmo
          </strong>
          . A troca não acontece em encontros na água, com lendários e ultra-raros, nem com o líder
          da manada. A faixa de nível é a registrada na tabela de cada área; o nível do Ditto
          acompanha o encontro que ele substitui.
        </p>
        <div className="ditto-table-wrap">
          <table className="ditto-table">
            <thead>
              <tr>
                <th>Área</th>
                <th>Nível</th>
                <th>Horário</th>
              </tr>
            </thead>
            <tbody>
              {ZONAS_FURTIVAS.map((zona) => (
                <tr key={zona.rotulo}>
                  <td>{zona.rotulo}</td>
                  <td>{levelLabel(zona)}</td>
                  <td>{PERIODO_LABEL[zona.periodo] || zona.periodo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="ditto-zone-block">
        <h3>Onde o Ditto é encontro normal — e também nasce disfarçado</h3>
        <p>
          Nestas áreas o Ditto aparece na tabela como qualquer outro Pokémon; quando ele é sorteado,
          nasce disfarçado do mesmo jeito.
        </p>
        <div className="ditto-table-wrap">
          <table className="ditto-table">
            <thead>
              <tr>
                <th>Área</th>
                <th>Nível</th>
                <th>Chance</th>
                <th>Horário</th>
              </tr>
            </thead>
            <tbody>
              {ZONAS_DIRETAS.map((zona) => (
                <tr key={`${zona.rotulo}-${zona.periodo}`}>
                  <td>{zona.rotulo}</td>
                  <td>{levelLabel(zona)}</td>
                  <td>
                    {zona.chance != null
                      ? `${zona.chance.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`
                      : '—'}
                  </td>
                  <td>{PERIODO_LABEL[zona.periodo] || zona.periodo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <h2 className="ditto-h2">
        <Search size={19} /> {`Os ${INEDITAS.length} disfarces inéditos`}
      </h2>
      <p className="ditto-note">
        A lista completa das espécies que só existem no jogo como disfarce do Ditto. Use a busca
        para conferir um nome.
      </p>
      <label className="ditto-search">
        <Search size={16} />
        <input
          type="search"
          aria-label="Buscar disfarce inédito pelo nome"
          placeholder="Buscar pelo nome…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </label>
      <p className="ditto-count" role="status">
        {`Mostrando ${ineditas.length} de ${INEDITAS.length} disfarces`}
      </p>
      {ineditas.length > 0 ? (
        <ul className="ditto-chips">
          {ineditas.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      ) : (
        <p className="ditto-note">Nenhum disfarce encontrado com esse nome.</p>
      )}

      <p className="ditto-fonte">
        {`Dados conferidos nos arquivos do jogo (PUE ${DITTO_VERSION}): a lista de disfarces, as tabelas de encontros e o script da mecânica.`}
      </p>
    </section>
  );
}
