import { useMemo, useState } from 'react';
import { Clock, Ear, Heart, LifeBuoy, Search, Shield, Sparkles, Swords, Trophy } from 'lucide-react';
import { pokemonSprite, useSpriteFallback } from '../pokemonSprites.js';
import {
  RESCUE_JACKPOTS,
  RESCUE_MECANICA,
  RESCUE_VERSION,
  RESCUE_ZONAS,
  chanceLabel,
  filterZonas,
  levelLabel,
  speciesId,
} from '../rescue.js';
import './RescuePage.css';

// Guia de Resgates Selvagens (#resgates): sistema "N17" do PUE 1.0.11,
// minerado de data/rescue.json, das tabelas de encontros e dos scripts
// wild_rescue.gd, rescue_event.gd, game.gd, mon.gd e wild_friend.gd.
// Os detalhes completos da análise estão no cabeçalho de src/rescue.js.

export default function RescuePage({ onPokemon }) {
  const [busca, setBusca] = useState('');
  const zonas = useMemo(() => filterZonas(busca), [busca]);
  const totalVitimas = RESCUE_ZONAS.reduce((soma, zona) => soma + zona.vitimas.length, 0);

  const openSpecies = (nome) => {
    const id = speciesId(nome);
    if (id != null && onPokemon) onPokemon(id);
  };

  return (
    <section className="rescue-page">
      <header className="rescue-hero">
        <div className="rescue-hero-copy">
          <span className="rescue-kicker">
            <LifeBuoy size={15} /> {`EXPLORAÇÃO · PUE ${RESCUE_VERSION}`}
          </span>
          <h1>Resgates selvagens</h1>
          <p>
            Explorando as rotas, o Mt. Moon e o Rock Tunnel, você pode ouvir um{' '}
            <strong>Pokémon chorando, encurralado por atacantes</strong>. É um resgate: vença o
            chefe do cerco e a vítima — um <strong>bom espécime</strong> — passa a seguir você como
            companheira.
          </p>
          <p className="rescue-note">
            {`Este guia cobre as ${RESCUE_ZONAS.length} zonas onde o resgate acontece, as ${totalVitimas} vítimas possíveis de cada uma e as espécies raríssimas de peso 1 escondidas nas tabelas.`}
          </p>
        </div>
        <div className="rescue-hero-art" aria-hidden="true">
          <img src={pokemonSprite(1, true)} onError={(e) => useSpriteFallback(e, 1, true)} alt="" />
          <span className="rescue-dex">
            #0001 <b>BULBASAUR</b>
          </span>
        </div>
      </header>

      <h2 className="rescue-h2">
        <LifeBuoy size={19} /> Como funciona
      </h2>
      <div className="rescue-cards">
        <article className="rescue-card">
          <h3>
            <Ear size={16} /> O choro entrega
          </h3>
          <p>
            {`O resgate nasce a ${RESCUE_MECANICA.distancia[0]}–${RESCUE_MECANICA.distancia[1]} m de você, e a vítima chora a cada ${RESCUE_MECANICA.choroSegundos} segundos. Siga o som: sem chegar perto, nada acontece.`}
          </p>
        </article>
        <article className="rescue-card">
          <h3>
            <Clock size={16} /> {`${RESCUE_MECANICA.confrontoSegundos / 60} minutos de cerco`}
          </h3>
          <p>
            A vítima fica encurralada por 2 ou 3 atacantes. Se o confronto completar{' '}
            {RESCUE_MECANICA.confrontoSegundos} segundos sem você intervir, ela foge — e, depois
            que um evento termina, o próximo só pode nascer após{' '}
            {RESCUE_MECANICA.resfriamentoSegundos / 60} minutos.
          </p>
        </article>
        <article className="rescue-card">
          <h3>
            <Swords size={16} /> A batalha é com o chefe
          </h3>
          <p>
            Ao aceitar ajudar, os outros atacantes se dispersam e você enfrenta só o chefe, 1 nível
            acima da vítima. Vencer ou capturar o chefe completa o resgate; perder ou desistir faz
            a vítima fugir.
          </p>
        </article>
        <article className="rescue-card">
          <h3>
            <Sparkles size={16} /> Bom espécime
          </h3>
          <p>
            {`Toda vítima nasce com a natureza perfeita para a espécie e IVs altos: cada atributo é sorteado entre ${RESCUE_MECANICA.ivMin} e ${RESCUE_MECANICA.ivMax} (o máximo é ${RESCUE_MECANICA.ivMax}). É um Pokémon acima da média antes mesmo de entrar numa Poké Bola.`}
          </p>
        </article>
        <article className="rescue-card">
          <h3>
            <Shield size={16} /> Companheira, não equipe
          </h3>
          <p>
            {`A vítima resgatada não entra na equipe na hora: ela vira uma companheira selvagem que segue você pelo mapa (no máximo ${RESCUE_MECANICA.maxAmigos} ao mesmo tempo). Com ${RESCUE_MECANICA.maxAmigos} companheiras, nenhum resgate novo aparece.`}
          </p>
        </article>
        <article className="rescue-card">
          <h3>
            <Heart size={16} /> Amizade até a captura
          </h3>
          <p>
            {`Ela começa com amizade ${RESCUE_MECANICA.amizadeInicial}. Andar junto, fazer carinho, alimentar e fazer piquenique aumentam a amizade; a captura só abre com ${RESCUE_MECANICA.amizadeCaptura} ou mais — e com ${RESCUE_MECANICA.amizadeVinculo} ou mais a captura é garantida e ela passa a ser guardada no seu save.`}
          </p>
        </article>
      </div>
      <p className="rescue-note">
        Nem todo evento de rota é resgate: o mesmo sorteio pode trazer um Pokémon ferido para
        curar, um sistema irmão deste. E as Rotas 1 e 2 não têm resgate de propósito — o primeiro é
        o tutorial da Floresta de Viridian, com um Caterpie encurralado por um Kakuna e dois
        Weedle.
      </p>

      <h2 className="rescue-h2">
        <Trophy size={19} /> Os jackpots: peso 1
      </h2>
      <p className="rescue-note">
        Em cada tabela, quase todas as vítimas têm peso 12–40. As de <strong>peso 1</strong> são as
        mais raras do resgate — rotuladas aqui como peso 1, sem maquiagem:
      </p>
      <div className="rescue-jackpots">
        {RESCUE_JACKPOTS.map((jackpot) => (
          <button
            key={`${jackpot.zona.id}-${jackpot.especie}`}
            type="button"
            className="rescue-jackpot"
            onClick={() => openSpecies(jackpot.especie)}
          >
            <img
              src={pokemonSprite(speciesId(jackpot.especie), true)}
              onError={(e) => useSpriteFallback(e, speciesId(jackpot.especie), true)}
              alt=""
              loading="lazy"
            />
            <span className="rescue-jackpot-name">{jackpot.especie}</span>
            <span className="rescue-jackpot-zone">
              {`${jackpot.zona.rotulo} · peso 1 · ${chanceLabel(jackpot, jackpot.zona)}`}
            </span>
          </button>
        ))}
      </div>

      <h2 className="rescue-h2">
        <Search size={19} /> Zonas, vítimas e atacantes
      </h2>
      <label className="rescue-search">
        <Search size={16} />
        <input
          type="search"
          aria-label="Buscar por zona, vítima ou atacante"
          placeholder="Buscar por zona, vítima ou atacante…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </label>
      <p className="rescue-count" role="status">
        {`Mostrando ${zonas.length} de ${RESCUE_ZONAS.length} zonas`}
      </p>
      {zonas.length > 0 ? (
        <div className="rescue-zones">
          {zonas.map((zona) => (
            <article key={zona.id} className="rescue-zone">
              <header className="rescue-zone-head">
                <h3>{zona.rotulo}</h3>
                <span className="rescue-zone-meta">
                  {levelLabel(zona)} · {`${zona.vitimas.length} vítimas`}
                </span>
              </header>
              <p className="rescue-attackers">
                Atacantes: <strong>{zona.chefe} (chefe)</strong>
                {zona.atacantes.length > 1 && <> + {zona.atacantes.slice(1).join(', ')}</>}
              </p>
              <ul className="rescue-victims">
                {zona.vitimas.map((vitima) => (
                  <li key={vitima.especie} className={vitima.peso === 1 ? 'is-jackpot' : ''}>
                    <button
                      type="button"
                      className="rescue-victim-name"
                      onClick={() => openSpecies(vitima.especie)}
                    >
                      {vitima.especie}
                    </button>
                    <span className="rescue-victim-meta">
                      {vitima.peso === 1 && <em className="rescue-jackpot-tag">peso 1</em>}
                      {`peso ${vitima.peso} · ${chanceLabel(vitima, zona)}`}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      ) : (
        <p className="rescue-note">Nenhuma zona encontrada com essa busca.</p>
      )}

      <p className="rescue-fonte">
        {`Dados conferidos nos arquivos do jogo (PUE ${RESCUE_VERSION}): a tabela de resgates, as tabelas de encontros e os scripts da mecânica.`}
      </p>
    </section>
  );
}
