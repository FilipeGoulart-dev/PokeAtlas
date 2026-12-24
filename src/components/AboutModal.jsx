import { dexCount } from '../pokedex.js';
import encounters from '../data/pba-locations.js';
import release from '../data/pue-release.json' with { type: 'json' };
import Modal from './Modal.jsx';
import Pokeball from './Pokeball.jsx';
import { Shield, ExternalLink } from 'lucide-react';

export default function AboutModal({ onClose }) {
  const { source, coverage } = encounters;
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
          <br />
          Golpes, itens, equipes e o guia foram conferidos com o PUE {release.currentVersion} em 22
          dez 2026. Parte dos textos de consulta vem do Guia do Jogador do PUE{' '}
          {release.guideVersion}, e cada tela rotula a versão dos seus dados. A Pokédex nacional
          inclui espécies de referência. A ausência de encontro selvagem não exclui obtenção por
          presente, evolução ou evento.
        </p>
      </div>
      <h3>Fontes e créditos</h3>
      <ul className="sources-list">
        <li>
          <strong>Pokémon Ultimate Evolved · criado por Lyran (Lyran Games)</strong>
          <span>
            O jogo documentado por esta wiki. Os canais oficiais abaixo são os que o próprio jogo
            indica nos seus arquivos.
          </span>
        </li>
        <li>
          <a href="https://discord.gg/NAy8W3H33W" target="_blank" rel="noreferrer">
            Discord · servidor do projeto <ExternalLink size={14} />
          </a>
          <span>Servidor oficial da comunidade do Pokémon Ultimate Evolved.</span>
        </li>
        <li>
          <a href="https://www.youtube.com/@LyranGames" target="_blank" rel="noreferrer">
            YouTube · @LyranGames <ExternalLink size={14} />
          </a>
          <span>Canal do Lyran, criador do jogo, no YouTube.</span>
        </li>
        <li>
          <strong>{source.name} · tabelas de encontros extraídas do jogo</strong>
          <span>
            O arquivo {source.fileName} reúne {coverage.encounterRecords.toLocaleString('pt-BR')}{' '}
            registros de encontro de {coverage.speciesWithEncounters.toLocaleString('pt-BR')}{' '}
            espécies em {coverage.encounterTables.toLocaleString('pt-BR')} tabelas. Os dados de
            local, nível, peso e horário são consultados localmente.
          </span>
        </li>
        <li>
          <a href="https://github.com/pret/pokefirered" target="_blank" rel="noreferrer">
            pret/pokefirered · dados de referência <ExternalLink size={14} />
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
