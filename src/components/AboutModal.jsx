import { dexCount } from '../pokedex.js';
import wikiLocations from '../data/pba-locations.js';
import Modal from './Modal.jsx';
import Pokeball from './Pokeball.jsx';
import { Shield, ExternalLink } from 'lucide-react';

export default function AboutModal({ onClose }) {
  return (
    <Modal onClose={onClose} label="Sobre o PokéAtlas" className="about-modal">
      <span className="brand-mark">
        <Pokeball size={30} />
      </span>
      <div className="eyebrow">FEITO POR FÃS, PARA TREINADORES</div>
      <h2>Um atlas. Muitas descobertas.</h2>
      <p>O PokéAtlas é uma wiki independente feita por fãs de Pokémon Ultimate Evolved.</p>
      <div className="author-credit-card">
        <div className="eyebrow">IDEALIZAÇÃO E DESENVOLVIMENTO</div>
        <strong>Filipe Goularte de Andrade Resende</strong>
        <p>
          Projeto criado e mantido por <strong>@FilipeGoulart-dev</strong> para reunir em um único
          guia a Pokédex nacional de {dexCount} espécies, os mapas de encontros, as ferramentas de
          batalha, os catálogos de golpes e itens e o simulador de PokeCriação.
        </p>
        <div className="author-credit-links">
          <a href="https://github.com/FilipeGoulart-dev" target="_blank" rel="noreferrer">
            GitHub · @FilipeGoulart-dev <ExternalLink size={12} />
          </a>
          <a href="https://github.com/FilipeGoulart-dev/PokeAtlas" target="_blank" rel="noreferrer">
            Repositório do Projeto <ExternalLink size={12} />
          </a>
        </div>
      </div>
      <div className="info-note">
        <Shield size={21} />
        <p>
          <strong>Cada informação tem sua fonte.</strong>
          <br />A Pokédex e as ferramentas incluem espécies de referência sem disponibilidade
          confirmada no jogo. As localizações de Battle Advanced vêm do Markdown da PBA Wiki. A
          linha de Gible é uma adição do mod Pokémon Battle Advanced Coop, com localização informada
          e chance estimada separadamente. A ausência de encontro registrado não significa
          impossibilidade de obtenção. Este não é um guia oficial do fangame.
        </p>
      </div>
      <h3>Fontes e créditos</h3>
      <ul className="sources-list">
        <li>
          <a href={wikiLocations.source.url} target="_blank" rel="noreferrer">
            PBA Wiki · localizações de Battle Advanced <ExternalLink size={14} />
          </a>
          <span>
            Dados do arquivo {wikiLocations.source.fileName}:{' '}
            {wikiLocations.coverage.includedSpecies} espécies, incluindo as 151 de Kanto, e{' '}
            {wikiLocations.coverage.includedRecords.toLocaleString('pt-BR')} registros de aparição.
            O arquivo é lido localmente, sem consultas à rede. Nomes, níveis, chances e horários são
            preservados conforme o Markdown.
          </span>
        </li>
        <li>
          <a href="https://www.patreon.com/cw/DaiganGames" target="_blank" rel="noreferrer">
            Daigan Games · página do criador <ExternalLink size={14} />
          </a>
          <span>Resumos públicos consultados. Publicações completas com acesso restrito.</span>
        </li>
        <li>
          <a href="https://pbawiki.server.tec.br/pt/golpes" target="_blank" rel="noreferrer">
            PBA Wiki · golpes <ExternalLink size={14} />
          </a>
          <span>
            155 golpes da primeira geração em pba_golpes_pokemon.md, com nomes em inglês, tipos e
            informações em português.
          </span>
        </li>
        <li>
          <a href="https://pbawiki.server.tec.br/pt/itens" target="_blank" rel="noreferrer">
            PBA Wiki · itens <ExternalLink size={14} />
          </a>
          <span>
            78 itens da primeira geração em pba_itens_pokemon.md. Preços, efeitos e obtenção seguem
            o documento fornecido; imagens são referências dos jogos Pokémon, não extrações de
            Battle Advanced.
          </span>
        </li>
        <li>
          <a href="https://github.com/pret/pokefirered" target="_blank" rel="noreferrer">
            pret/pokefirered · dados e PokeCriação <ExternalLink size={14} />
          </a>
          <span>
            Atributos, tipos, habilidades, grupos de ovos, ciclos de eclosão e movimentos de ovo da
            Geração III (species_info.h e egg_moves.h) para os 151 Pokémon de Kanto, além de sprites
            de treinadores. Não é fonte de localizações.
          </span>
        </li>
        <li>
          <a href="https://github.com/PokeAPI/pokeapi" target="_blank" rel="noreferrer">
            PokeAPI · Pokédex nacional <ExternalLink size={14} />
          </a>
          <span>
            Espécies, evoluções, formas, gêneros e encontros dos jogos oficiais. Fora de Kanto,
            também fornece a referência para golpes, EVs e criação. Os jogos de origem são indicados
            na aba Golpes de cada ficha. As traduções do simulador são do projeto.
          </span>
        </li>
        <li>
          <a href="https://pokestats.gg/" target="_blank" rel="noreferrer">
            PokeStats · imagens da Pokédex <ExternalLink size={14} />
          </a>
          <span>
            As miniaturas usam as mesmas imagens estáticas da Pokédex. Sprites locais são reservas
            quando disponíveis; imagens externas podem precisar de conexão.
          </span>
        </li>
        <li>
          <a href="https://github.com/PokeAPI/sprites" target="_blank" rel="noreferrer">
            PokéAPI / sprites <ExternalLink size={14} />
          </a>
          <span>
            Sprites animados de Black/White, reservas estáticas de FR/LG, ilustrações oficiais e
            imagens de itens (artes Dream World e sprites de inventário).
          </span>
        </li>
        <li>
          <a href="https://github.com/Purukitto/pokemon-data.json" target="_blank" rel="noreferrer">
            Pokémon data <ExternalLink size={14} />
          </a>
          <span>Fonte complementar de nomes e medidas dos Pokémon de Kanto.</span>
        </li>
      </ul>
      <p className="fine-print">
        O mapa utiliza arte isométrica ilustrada da região de Kanto com plaquinhas interativas
        esquemáticas, não um modelo extraído dos mapas do fangame. Pokémon e personagens pertencem a
        Nintendo, Game Freak e Creatures. Projeto independente desenvolvido por Filipe Goularte de
        Andrade Resende, sem afiliação oficial. Seus dados ficam salvos apenas localmente.
      </p>
    </Modal>
  );
}
