import { useId, useState } from 'react';
import { CircleHelp, Feather, Heart, Moon, Star, Sun, Swords, Wheat, Wind } from 'lucide-react';
import JourneySection from '../components/JourneySection.jsx';
import PicnicPot from '../components/PicnicPot.jsx';
import {
  berryNames,
  cookingBerries,
  dishNames,
  flavorNames,
  statNames,
  statusNames,
} from '../picnic.js';
import { PUE_DISH_ART, PUE_ITEM_ART } from '../data/pueItemArt.js';
import { CaptureContestCalculator, MiningPlanner, TalentPlanner } from './PueJourneyTools.jsx';
import release from '../data/pue-release.json' with { type: 'json' };
import mining from '../data/pue-guide-mining.json' with { type: 'json' };

const recipes = [
  ['Mingau', 'Livre', 'Rice e 2 frutas iguais', '25%', '+1 no atributo do sabor'],
  [
    'Legumes',
    'Cozinha de Campo 1',
    'Bitter Herbs, Salt e 2 frutas',
    '35%',
    '+2 no atributo do sabor e −1 no oposto',
  ],
  [
    'Chá de Ervas',
    'Cozinha de Campo 1',
    'Honey e 2 frutas de status',
    '30%',
    'Escudo de uma carga contra o status',
  ],
  [
    'Ensopado',
    'Cozinha de Campo 2',
    '2 Tiny Mushroom e 2 frutas',
    '50%',
    '+1 no atributo do sabor e +1 em Defesa Especial',
  ],
  [
    'Curry',
    'Cozinha de Campo 2',
    'Rice, Spices, 2 frutas e 2 frutas de status',
    '60%',
    '+1 no atributo do sabor e escudo',
  ],
  [
    'Gratinado',
    'Cozinha de Campo 3',
    'Milk e 3 pares de frutas de sabores distintos',
    '60%',
    '+1 em três atributos',
  ],
  [
    'Caldo',
    'Cozinha de Campo 3',
    'Big Mushroom, 2 Bitter Herbs, Salt, Rice e 2 frutas de status',
    '75%',
    '+1 em um atributo e imunidade ao status',
  ],
  [
    'Banquete',
    'Talento Banquete',
    'Big Mushroom, Milk, Honey, Rice, Spices, 2 frutas e 2 frutas de status',
    '100%',
    '+2 em um atributo, −1 no oposto e imunidade',
  ],
];

// A primeira célula traz o ícone próprio da fruta (pueItemArt.js), o mesmo
// que a Panela Interativa mostra nos chips e nas vagas.
const berryRows = cookingBerries.map((berry) => [
  <span className="berry-name-cell">
    <img className="berry-name-art" src={PUE_ITEM_ART[berry.id]} alt="" loading="lazy" />
    {berryNames[berry.id]}
  </span>,
  flavorNames[berry.flavor],
  statNames[berry.stat],
  statNames[berry.opposite],
  berry.status ? statusNames[berry.status] : '—',
]);

// A primeira célula traz a arte do prato (PUE_DISH_ART, arte do próprio
// jogo), no mesmo padrão da tabela de frutas.
const dishIdByName = Object.fromEntries(
  Object.entries(dishNames).map(([id, name]) => [name, id]),
);
const recipeRows = recipes.map(([name, ...values]) => [
  <span className="berry-name-cell">
    <img
      className="berry-name-art"
      src={PUE_DISH_ART[dishIdByName[name]]}
      alt=""
      loading="lazy"
    />
    {name}
  </span>,
  ...values,
]);

// As tabelas de referência ficam atrás do botão "Ver receitas": quem quer
// testar a mistura usa a panela interativa; quem quer a receita pronta
// clica e abre as tabelas (receitas e frutas da mesa de cozinha).
function PicnicRecipesReveal() {
  const [open, setOpen] = useState(false);
  const regionId = useId();
  return (
    <div className="picnic-recipes-reveal">
      <button
        type="button"
        className="secondary-button"
        aria-expanded={open}
        aria-controls={regionId}
        onClick={() => setOpen(!open)}
      >
        {open ? 'Ocultar receitas' : 'Ver receitas'}
      </button>
      {open && (
        <div id={regionId}>
          <ReferenceTable
            caption="Receitas do piquenique"
            columns={['Prato', 'Requisito', 'Ingredientes', 'Cura imediata', 'Bônus']}
            rows={recipeRows}
          />
          <p>
            Sabores picante, azedo, doce, seco e amargo favorecem Ataque, Defesa, Velocidade, Ataque
            Especial e Defesa Especial, respectivamente.
          </p>
          <ReferenceTable
            caption="Frutas da mesa de cozinha"
            columns={[
              'Fruta',
              'Sabor',
              'Atributo favorecido',
              'Atributo oposto',
              'Status que cura',
            ]}
            rows={berryRows}
          />
        </div>
      )}
    </div>
  );
}

function ReferenceTable({ caption, columns, rows }) {
  return (
    <div className="guide-table-scroll" role="region" aria-label={caption} tabIndex={0}>
      <table className="guide-reference-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...values], rowIndex) => (
            <tr key={typeof name === 'string' ? name : rowIndex}>
              <th scope="row">{name}</th>
              {values.map((value, index) => (
                <td key={columns[index + 1]}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const percent = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function ExplorationTopics({ mealsPerDay }) {
  return (
    <>
      <JourneySection
        id="journey-mineracao"
        title="Mineração e atividades de coleta"
        image="items/old-amber.png"
      >
        <p>
          Mineração, colheita e culinária são atividades abertas a qualquer treinador. A culinária
          usa os talentos de Cuidador para desbloquear pratos.
        </p>
        <p>
          Interaja com os veios usando <kbd>E</kbd>. Em 15% das tentativas, em vez do achado, um
          Pokémon que dormia na pedra acorda e luta: Geodude (10% por tentativa) ou Sandshrew (5%),
          nos níveis 8 a 11. A emboscada só acontece com um Pokémon saudável no time, e o veio é
          consumido nos dois desfechos — achado ou luta. A reposição ocorre após 30 minutos de
          tempo jogado (o relógio do PC não conta).
        </p>
        <p>
          As chances das tabelas abaixo já são as efetivas por veio: já descontam a emboscada de
          15%. Sem um Pokémon saudável no time, não há emboscada e as chances de cada item são um
          pouco maiores.
        </p>
        <p>
          Os achados raros dos veios são filtrados pelo nível da profissão Mineração. Sem a
          profissão ou sem o nível necessário, o veio entrega apenas os achados comuns — o jogo
          avisa que há algo mais fundo que só quem é Minerador consegue tirar. As chances
          exibidas nas tabelas abaixo não mudam.
        </p>
        <ul>
          <li>Pedreira Velha, ao norte de Pewter · 5 veios.</li>
          <li>Pouso dos Mineiros, na Rota 3 sul · 4 veios.</li>
          <li>Sítio dos Fósseis, na Rota 4 sul · 4 veios.</li>
        </ul>
        {Object.entries(mining).map(([area, drops]) => (
          <ReferenceTable
            key={area}
            caption={
              area === 'pedreira' ? 'Achados da Pedreira Velha' : 'Achados dos veios de caverna'
            }
            columns={['Item', 'Chance por veio', 'Quantidade']}
            rows={drops.map(({ name, chance, min, max }) => [
              name,
              percent.format(chance) + '%',
              min === max ? min : min + '–' + max,
            ])}
          />
        ))}
        <p>
          Use <kbd>E</kbd> para colher de 1 a 3 frutas. A maioria dos arbustos repõe em 20 minutos
          reais. Os de frutas mais raras podem demorar até 90 minutos. Cogumelos reaparecem no
          próximo dia do jogo.
        </p>
        <p>
          <a href="#items">Consultar itens de evolução e materiais</a>
        </p>
      </JourneySection>
      <MiningPlanner />
      <JourneySection
        id="journey-piquenique"
        title="Piquenique e receitas"
        image="guide/picnic-stew.png"
      >
        <p>
          Inicie o piquenique no menu de pausa, ao ar livre, em chão firme e com um Pokémon
          saudável. A toalha oferece a ação de cozinhar. O time recupera HP e PP durante a pausa e
          ganha amizade.
        </p>
        <p>
          São até {mealsPerDay} pratos por dia de jogo. Em geral, o bônus dura 150 minutos. O
          Banquete dura 180 minutos e exige Cozinha de Campo no nível 3 e cinco pontos gastos em
          Cuidador.
        </p>
        <PicnicPot />
        <p>
          <a href="#items">Consultar ingredientes e locais de compra</a>
        </p>
        <PicnicRecipesReveal />
      </JourneySection>
      <JourneySection
        id="journey-concursos"
        title="Concursos, corridas e outras atividades"
        image="items/safari-ball.png"
      >
        <ul>
          <li>
            Concurso de Insetos na Pousada da Floresta e Concurso de Água na Margem Oeste de
            Cerulean. Você tem três minutos para capturar. Conta a melhor captura, com bônus por
            raridade, nível e Shiny.
          </li>
          <li>
            Corrida do Pasto, na Rota 5 leste. Passe pelos seis aros em menos de 26 s para bronze,
            19 s para prata ou 16 s para ouro.
          </li>
          <li>
            Termas do Sopé, na Rota 3 sul. Recuperam HP e PP de todo o time e podem ser usadas a
            cada 10 minutos reais.
          </li>
          <li>
            Modo foto. Use <kbd>P</kbd> no mapa para ajustar a câmera e salvar uma imagem PNG.
          </li>
          <li>
            Cycling Road. A bicicleta da loja de Cerulean é usada automaticamente no trecho das
            Rotas 16, 17 e 18 quando está na mochila.
          </li>
        </ul>
      </JourneySection>
      <CaptureContestCalculator />
      <JourneySection
        id="journey-eventos"
        title="Hordas, resgates e eventos do mapa"
        image="sprites/19.png"
      >
        <p>
          Hordas reúnem de quatro a seis Pokémon da mesma espécie. Cada integrante sorteia Shiny
          separadamente. Andarilhos aceitam desafios e podem oferecer revanches.
        </p>
        <p>
          Na 1.1.0b, o Sweet Scent (Aroma) mudou: em vez de chamar selvagens por 60 segundos, ele
          puxa direto para uma luta com um selvagem da área. Há 20% de chance de a luta ser uma
          horda de 4 a 6 Pokémon da mesma espécie, mas a horda só sai de espécies comuns ou
          incomuns; raras e ultra raras vêm sozinhas. No co-op, vale um Aroma por vez no mesmo
          mapa, para a sala toda, e quem do grupo estiver perto entra na luta.
        </p>
        <p>
          Em campo aberto podem surgir brilhos no chão, árvores com um ponto de interrogação e
          surtos de selvagens. Em resgates, vença o grupo atacante ou trate o Pokémon ferido com um
          item adequado. Com amizade a partir de 50, é possível oferecer uma bola ao Pokémon amigo.
        </p>
        <p>
          Os mini eventos aleatórios começam após cerca de 2 min 30 s ao ar livre e depois acontecem
          a cada 4 min 20 s a 7 min 10 s, ficando no mapa por até 5 minutos: um brilho no chão com
          item sorteado, um surto de 4 ou 5 Pokémon de uma espécie pouco comum da zona, uma árvore
          que balança (sacudir derruba frutas, item ou um Pokémon) ou um{' '}
          <strong>caixeiro-viajante</strong> com banca temporária.
        </p>
        <p>
          Desde a 1.0.6, o estoque do caixeiro depende do tipo de lugar — água, caverna, floresta,
          campo, cidade ou fim de jornada — e das suas insígnias: menos de 3 insígnias é o estoque
          inicial; com 3 ou mais, o estoque melhora.
        </p>
        <p>
          <a href="#map">Consultar o mapa</a> · <a href="#roteiro/shiny">Abrir Caça Shiny</a>
        </p>
      </JourneySection>
      <JourneySection
        id="journey-alfa"
        title="Pokémon Alfa e Habilidade Oculta"
        image="sprites/25.png"
      >
        <p>
          Desde a 1.0.6, o <strong>líder de uma manada ou horda</strong> pode nascer{' '}
          <strong>Alfa</strong>: corpo 1,4× maior, aura vermelha pulsante, etiqueta ALFA,{' '}
          <strong>3 IVs perfeitos</strong> e <strong>5 a 8 níveis acima</strong> do que a zona
          sorteou. A chance é de <strong>1 em 25 manadas</strong> — conte manadas, não Pokémon
          individuais. Pokémon solitário, de surto, de treinador, presente, inicial, ovo, encontro
          fixo e lendário nunca são Alfa, e ovo não herda a marca. Não há amuleto, isca, corrente,
          talento ou clima que aumente o sorteio: para localizar mais fácil, cace nos campos de
          horda e no horário em que a espécie alvo lidera mais manadas.
        </p>
        <p>
          A <strong>Habilidade Oculta</strong> (Hidden Ability) é a habilidade rara oficial da
          espécie, quando o jogo a implementa. Um selvagem comum (grama, água, pesca ou surto) tem{' '}
          <strong>1 em 100</strong> de chance de vir com ela. Na creche, a mãe — ou o pai que não é
          Ditto — com a Habilidade Oculta passa para o filhote em <strong>60% dos ovos</strong>.
          Treinador, presente, inicial, encontro fixo e lendário de evento nunca trazem Habilidade
          Oculta. A ficha de cada espécie na Pokédex mostra a Habilidade Oculta quando ela existe no
          jogo.
        </p>
        <p>
          <a href="#roteiro/odds/alfa">Abrir o localizador Alfa</a> ·{' '}
          <a href="#pokedex">Consultar habilidades na Pokédex</a> ·{' '}
          <a href="#breeding">Abrir PokeCriação</a>
        </p>
      </JourneySection>

      <JourneySection
        id="journey-moradores"
        title="Moradores que dão ou trocam itens e prêmios da Pokédex"
        image="items/lucky-egg.png"
      >
        <p>
          Além dos pedidos, vários moradores dão um item uma vez ou fazem troca sem limite (Guia do
          Jogador · PUE {release.guideVersion}):
        </p>
        <ReferenceTable
          caption="Moradores que dão ou trocam coisas"
          columns={['Quem', 'Onde', 'O que faz']}
          rows={[
            ['Carpinteiro Anselmo', 'Oficina do Anselmo, Pallet', 'Dá 2× Escape Rope (uma vez)'],
            [
              'Doceira Dália',
              'Casa da Horta, Pallet',
              'Troca 3× Oran Berry por 1× Sitrus Berry, sem limite',
            ],
            ['Sitiante Jurema', 'Casa do Sítio, Rota 1 leste', 'Dá 2× Milk (uma vez)'],
            ['Pescador Zito', 'Casa do Pescador, Viridian', 'Dá 3× Net Ball (uma vez)'],
            ['Aprendiz Bela', 'Casa do Canteiro, Pewter', 'Dá 1× Hard Stone (uma vez)'],
            ['Remador Guto', 'Clube de Remo, Cerulean', 'Dá 2× Net Ball (uma vez)'],
            ['Capitã Dulce', 'Casa das Marés, Cerulean', 'Dá 1× Dragon Scale (uma vez)'],
            ['Mecânica Tânia', 'Oficina de Bicicletas, Cerulean', 'Dá 1× Smoke Ball (uma vez)'],
            [
              'Artesã Nácar',
              'Ateliê das Pérolas, Cerulean',
              'Troca 3× Pearl por 1× Big Pearl, sem limite',
            ],
            ['Criadora Benta', 'Berçário, Rota 5 leste', 'Dá 1× Everstone (uma vez)'],
          ]}
        />
        <p>
          No laboratório do Oak (Ala de Pesquisa, em Pallet), a <strong>Assistente Lena</strong> é a
          Avaliadora da Pokédex: ela conta quantas espécies você já <strong>capturou</strong> (não
          só viu) e entrega um prêmio por faixa, uma vez cada:
        </p>
        <ReferenceTable
          caption="Prêmios do Avaliador da Pokédex"
          columns={['Capturadas', 'Prêmio']}
          rows={[
            ['5', '3× Great Ball'],
            ['10', '3× Super Potion'],
            ['15', '5× Nest Ball'],
            ['20', '1× Lucky Egg'],
            ['30', '2× Rare Candy'],
            ['40', '5× Ultra Ball'],
            ['50', '1× PP Up'],
            ['65', '3× Rare Candy'],
            ['80', '2× Max Revive'],
            ['100', '2× Nugget'],
            ['125', '5× Rare Candy'],
            ['150', '1× Master Ball'],
          ]}
        />
      </JourneySection>
    </>
  );
}

// Ícone de potencial da plaquinha de nome: forma simples desenhada no próprio
// site (sem arte de terceiros), na cor de cada faixa descrita pelo jogo.
function PotentialIcon({ shape, color }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    'aria-hidden': true,
    focusable: false,
  };
  if (shape === 'circle')
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8" fill={color} />
      </svg>
    );
  if (shape === 'diamond')
    return (
      <svg {...common}>
        <polygon points="12,3 21,12 12,21 3,12" fill={color} />
      </svg>
    );
  if (shape === 'hexagon')
    return (
      <svg {...common}>
        <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill={color} />
      </svg>
    );
  return (
    <svg {...common}>
      <polygon
        points="12,2 14.9,8.6 22,9.3 16.7,14.1 18.2,21 12,17.5 5.8,21 7.3,14.1 2,9.3 9.1,8.6"
        fill={color}
      />
    </svg>
  );
}

// Faixas de potencial pela soma dos seis IVs (0 a 186): cortes conferidos em
// data/breeder_level.json (overall_bands) da extração 1.3.0 do jogo. A coluna
// "quando aparece" segue data/pue_talentos.json e talentos.gd: o Olho de
// Criador mostra Comum e Bom; cada nível de Faixas de Potencial libera a
// faixa seguinte.
const potentialBands = [
  { shape: 'circle', color: '#9aa0a6', name: 'Comum', range: '0 a 89', unlock: 'Talento Olho de Criador' },
  { shape: 'diamond', color: '#34a853', name: 'Bom', range: '90 a 111', unlock: 'Talento Olho de Criador' },
  { shape: 'hexagon', color: '#3b82f6', name: 'Ótimo', range: '112 a 131', unlock: 'Faixas de Potencial, nível 1' },
  { shape: 'star', color: '#8e44ad', name: 'Excelente', range: '132 a 155', unlock: 'Faixas de Potencial, nível 2' },
  { shape: 'star', color: '#e6a817', name: 'Perfeito', range: '156 a 186', unlock: 'Faixas de Potencial, nível 3' },
];

const behaviorSigns = [
  { icon: Moon, color: '#5b7fa6', name: 'Lua com zzz', text: 'dormindo. Acorda se você chegar perto.' },
  { glyph: 'Z', color: '#8e44ad', name: 'Z roxo', text: 'descansando.' },
  { icon: CircleHelp, color: '#b08900', name: 'Interrogação', text: 'curioso com você.' },
  { icon: Star, color: '#e6a817', name: 'Estrela amarela girando', text: 'brincando.' },
  { icon: Heart, color: '#d64570', name: 'Corações', text: 'dois da mesma espécie se cuidando.' },
  { icon: Swords, color: '#c0392b', name: 'Garras vermelha e azul', text: 'dois se encarando.' },
  { icon: Feather, color: '#7a6a53', name: 'Pena', text: 'pousado.' },
  { icon: Wheat, color: '#8a6d3b', name: 'Sementes marrons', text: 'procurando comida.' },
  { icon: Sun, color: '#e67e22', name: 'Sol', text: 'tomando sol.' },
  { icon: Wind, color: '#7fb3c8', name: 'Risquinhos claros', text: 'levou um susto porque você chegou correndo.' },
];

function NameplateSection() {
  return (
    <JourneySection
      id="journey-plaquinha"
      title="A plaquinha de nome dos Pokémon selvagens"
      image="sprites/43.png"
    >
      <p>
        Ao se aproximar de um Pokémon selvagem, a plaquinha sobre ele mostra o nome da espécie e
        uma série de sinais. Parte deles só aparece para quem tem talentos da árvore Criador, no
        verso do Cartão de Treinador.
      </p>
      <p>
        <strong>O ícone de potencial</strong>
      </p>
      <p>
        O ícone colorido ao lado do nome é o potencial do Pokémon: a soma dos seis IVs, de 0 a
        186, dividida em cinco faixas. Os cortes abaixo foram conferidos nos arquivos do jogo.
      </p>
      <ReferenceTable
        caption="Faixas de potencial pela soma dos IVs"
        columns={['Potencial', 'Soma dos IVs', 'Quando aparece']}
        rows={potentialBands.map((band) => [
          <span className="potential-cell">
            <PotentialIcon shape={band.shape} color={band.color} />
            {band.name}
          </span>,
          band.range,
          band.unlock,
        ])}
      />
      <p>
        Sem o talento Olho de Criador, o ícone nem aparece. Com ele, o ícone distingue só Comum e
        Bom: um Pokémon de potencial maior aparece como Bom, com o losango verde. Cada nível do
        talento Faixas de Potencial, na árvore Criador, libera a faixa seguinte: Ótimo, depois
        Excelente, depois Perfeito.
      </p>
      <p>
        <strong>Outros sinais da placa</strong>
      </p>
      <ul>
        <li>
          <strong>Pokébola</strong> ao lado do nome: você já capturou essa espécie.
        </li>
        <li>
          <strong>♂ / ♀</strong>: o sexo do Pokémon. Também só aparece com o Olho de Criador.
        </li>
        <li>
          <strong>Bolinhas sobre a placa</strong>: quantos Pokémon tem no bando. A bolinha vazia
          é um integrante que já caiu.
        </li>
        <li>
          <strong>Nome e borda dourados</strong>: é um Shiny.
        </li>
        <li>
          <strong>Etiquetas ALFA, ULTRA RARO ou SPAWN LENDÁRIO</strong>: encontro especial.
        </li>
      </ul>
      <p>
        <strong>Animações sobre o Pokémon</strong>
      </p>
      <p>Os desenhos que aparecem sobre o Pokémon selvagem mostram o que ele está fazendo:</p>
      <ul className="nameplate-behaviors">
        {behaviorSigns.map((sign) => (
          <li key={sign.name}>
            {sign.icon ? (
              <sign.icon size={19} color={sign.color} aria-hidden />
            ) : (
              <span className="nameplate-glyph" style={{ color: sign.color }} aria-hidden>
                {sign.glyph}
              </span>
            )}
            <span>
              <strong>{sign.name}</strong>: {sign.text}
            </span>
          </li>
        ))}
      </ul>
      <p>
        Os talentos citados ficam no verso do Cartão de Treinador, na árvore Criador, na mesma
        aba do Planejador de Talentos.
      </p>
    </JourneySection>
  );
}

export function ProgressionTopics({ talentPlan, saveResumo }) {
  return (
    <>
      <JourneySection
        id="journey-experiencia"
        title="XP dos Pokémon, EXP Share e revanches"
        image="items/rare-candy.png"
      >
        <p>
          O XP de combate vai para quem participou. A partir do nível 26, o XP recebido começa a
          cair. No nível 50, o fator é de 15%. Cada Pokémon pode receber até cinco Rare Candies.
        </p>
        <p>
          Marque um Pokémon no menu do time para receber 30% do XP de um lutador, mesmo sem entrar
          em campo. Os três níveis de Exp. Compartilhada sobem esse valor para 38%, 47% e 55%.
        </p>
        <p>
          Treinadores comuns aceitam até três revanches por semana do jogo, com pelo menos um dia
          entre lutas. Líderes aceitam uma por semana. Um dia do jogo equivale a 72 minutos jogados,
          e a contagem é pelo tempo jogado do save. Revanche rende <strong>metade do XP</strong> e
          não entrega insígnia nem TM de novo.
        </p>
        <p>
          Cada derrota sua sobe a <strong>Revanche Evolutiva</strong> um degrau, até 5: a IA fica
          mais rápida e esperta, o nível do time adversário acompanha o seu (média da equipe no
          degrau 1, igual ao seu mais forte no 3, até +2 níveis no 5 — nunca mais que isso), os IVs
          sobem (mínimo 20 no degrau 2, 26 no 3, 31 no 4), entram evoluções, natureza ideal, golpes
          de TM, itens de cura na bolsa e item segurado no principal. Desde a 1.0.4, golpe de TM
          forte só entra quando o nível permite: poder 70+ a partir do nível 25, 85+ do 32 e 100+ do
          40.
        </p>
        <p>
          Depois do Hall da Fama, a <strong>Lia</strong> tem uma revanche especial própria em
          Vermilion, com equipe que muda conforme o nível do seu parceiro mais forte: abaixo do
          nível 55, Pikachu 46, Lanturn 47, Electabuzz 48 e Ampharos 50; a partir do 55, Raichu 51,
          Lanturn 52, Ampharos 53 e Electivire 55. Para a revanche comum de líder, a média de níveis
          da sua equipe precisa estar um degrau acima do time original dele.
        </p>
      </JourneySection>
      <JourneySection
        id="journey-nivel"
        title="Nível de Treinador, obediência e talentos"
        image="trainers/pue/versus/pue_v1_kai.png"
      >
        <p>
          Derrote adversários e chefes para ganhar XP de Treinador. A primeira captura de cada
          espécie rende 25 XP. O nível de Treinador vai de 1 a 50 e determina o limite de
          obediência.
        </p>
        <p>
          Você recebe um ponto por nível, inclusive no nível 1. Abra a aba Talentos no verso do
          Cartão de Treinador. Gaste 5 e 15 pontos na mesma árvore para abrir a segunda e a terceira
          faixa, respectivamente.
        </p>
        <ul>
          <li>
            <strong>Desafiante</strong> melhora esquiva, recarga, trocas e dano de combate.
          </li>
          <li>
            <strong>Criador</strong> desbloqueia a leitura de IV, acelera ovos e permite herdar
            natureza e golpes.
          </li>
          <li>
            <strong>Cuidador</strong> melhora amizade, cura e EXP Share, além de liberar receitas.
          </li>
        </ul>
      </JourneySection>
      <TalentPlanner plan={talentPlan} saveResumo={saveResumo} />
      <NameplateSection />
      <JourneySection
        id="journey-amizade"
        title="Amizade, Vontades e Aversões"
        image="sprites/25.png"
      >
        <p>
          A amizade vai de 0 a 255. Caminhar com o Pokémon, afagar, alimentar e fazer piquenique
          aumentam o vínculo. Soothe Bell acelera o ganho em 50%. Desmaiar reduz 20 pontos, salvo
          com o talento Amizade Firme.
        </p>
        <p>
          A natureza, o tipo e a espécie influenciam o sorteio. Um Guerreiro ganha amizade ao vencer
          lutas das quais participou, enquanto um Pacifista recebe ganhos maiores com carinho e
          piquenique. Na {release.guideVersion}, Vontade e Aversão tratam de assuntos diferentes.
          Confira as preferências na aba Detalhes do Pokémon.
        </p>
      </JourneySection>
      <JourneySection
        id="journey-evolucao"
        title="Natureza, IVs, EVs e evolução"
        image="items/thunder-stone.png"
      >
        <p>
          Naturezas não neutras aumentam um atributo em 10% e reduzem outro em 10%. Os IVs vão de 0
          a 31, e os EVs têm limite de 252 por atributo e 510 no total.
        </p>
        <p>
          No nível 10 de Treinador, o ganho de EVs dobra e o segundo kit de golpes é liberado. No
          nível 15, cada Pokémon pode redistribuir seus EVs uma vez.
        </p>
        <p>
          Além do nível, evoluções podem exigir amizade, pedras, horário, clima ou condições
          específicas. Consulte a ficha da espécie e a Creche da Rota 5.
        </p>
        <p>
          <a href="#pokedex">Abrir Pokédex</a> · <a href="#breeding">Abrir PokeCriação</a>
        </p>
      </JourneySection>
      <JourneySection
        id="journey-naturezas"
        title="Naturezas no PUE: as 25 e a natureza ideal"
        image="sprites/133.png"
      >
        <p>
          O PUE usa as <strong>25 naturezas oficiais</strong>, com os nomes em inglês e o efeito
          clássico: uma aumenta um atributo em <strong>10%</strong> e reduz outro em{' '}
          <strong>10%</strong>; o HP nunca muda. A fórmula é a oficial:{' '}
          <code data-i18n-text>⌊(2 × base + IV + ⌊EV ÷ 4⌋) × nível ÷ 100⌋</code>, com +5 e o ajuste da natureza nos
          demais atributos (no HP, +nível +10, sem natureza).
        </p>
        <ReferenceTable
          caption="As 25 naturezas do PUE"
          columns={['Natureza', 'Sobe (+10%)', 'Desce (−10%)']}
          rows={[
            ['Lonely', 'Ataque', 'Defesa'],
            ['Brave', 'Ataque', 'Velocidade'],
            ['Adamant', 'Ataque', 'Atq. Esp.'],
            ['Naughty', 'Ataque', 'Def. Esp.'],
            ['Bold', 'Defesa', 'Ataque'],
            ['Relaxed', 'Defesa', 'Velocidade'],
            ['Impish', 'Defesa', 'Atq. Esp.'],
            ['Lax', 'Defesa', 'Def. Esp.'],
            ['Timid', 'Velocidade', 'Ataque'],
            ['Hasty', 'Velocidade', 'Defesa'],
            ['Jolly', 'Velocidade', 'Atq. Esp.'],
            ['Naive', 'Velocidade', 'Def. Esp.'],
            ['Modest', 'Atq. Esp.', 'Ataque'],
            ['Mild', 'Atq. Esp.', 'Defesa'],
            ['Quiet', 'Atq. Esp.', 'Velocidade'],
            ['Rash', 'Atq. Esp.', 'Def. Esp.'],
            ['Calm', 'Def. Esp.', 'Ataque'],
            ['Gentle', 'Def. Esp.', 'Defesa'],
            ['Sassy', 'Def. Esp.', 'Velocidade'],
            ['Careful', 'Def. Esp.', 'Atq. Esp.'],
            ['Hardy', '— (neutra)', '—'],
            ['Docile', '— (neutra)', '—'],
            ['Serious', '— (neutra)', '—'],
            ['Bashful', '— (neutra)', '—'],
            ['Quirky', '— (neutra)', '—'],
          ]}
        />
        <p>
          <strong>Natureza ideal (regra do jogo).</strong> O PUE tem uma noção própria de natureza
          perfeita, a mesma que ele aplica aos espécimes de resgate (o "bom espécime"): sobe o maior
          entre Ataque e Atq. Esp. (empate vai para o físico); a Velocidade só sobe se for{' '}
          <em>maior</em> que os dois ataques; e quem desce é sempre o ataque não usado — nunca uma
          defesa. Por isso a natureza ideal de qualquer espécie é sempre Adamant, Modest, Jolly ou
          Timid. A aba <strong>Melhor build</strong> da ficha de cada Pokémon abre justamente nela,
          num simulador para testar as 25.
        </p>
        <ul>
          <li>
            <strong>Natureza é permanente:</strong> no PUE {release.version} não existem Nature
            Mints nem NPC que troque a natureza depois da captura.
          </li>
          <li>
            <strong>Sorteio uniforme:</strong> selvagens, inicial e presentes comuns sorteiam entre
            as 25 com a mesma chance. Synchronize não afeta a natureza de Pokémon selvagens no PUE. A habilidade só devolve condições de status em batalha.
          </li>
          <li>
            <strong>Na criação:</strong> quem segura a Everstone passa a própria natureza ao ovo (se
            os dois pais seguram, sorteia entre as duas); com o talento Natureza Herdada do Criador,
            o ovo herda a natureza da mãe mesmo sem a pedra.
          </li>
          <li>
            <strong>Natureza e personalidade:</strong> a natureza também pesa no sorteio da{' '}
            <strong>Vontade</strong> e da <strong>Aversão</strong> do Pokémon — naturezas que sobem
            Ataque puxam vontades como Guerreiro e Competitivo; as que descem Defesa pesam para a
            aversão Medroso.
          </li>
          <li>
            <strong>Leitura no resumo:</strong> enxergar a natureza de um Pokémon no resumo depende
            do talento de leitura da árvore de Criador.
          </li>
        </ul>
        <p className="fine-print">
          Tabela e regras conferidas nos arquivos do PUE {release.version} (stat_calc.gd e
          pue_vontades.json).
        </p>
      </JourneySection>
      <JourneySection
        id="journey-rankings"
        title="Rankings, PvP ranqueado e Liga online"
        image="items/poke-ball.png"
      >
        <p>
          O perfil online é opcional: com a conta conectada, o jogo mantém placares de{' '}
          <strong>Shinies verificados</strong>, <strong>PvP</strong> e <strong>Hall da Fama</strong>
          , além de um código de recuperação para não perder o perfil. Guarde esse código fora do
          jogo.
        </p>
        <p>
          No <strong>PvP ranqueado</strong>, cada treinador tem uma classificação Elo (todos começam
          em 1.000) que sobe e desce conforme os resultados, e os{' '}
          <strong>talentos de combate ficam desligados</strong> para a luta ser decidida pela
          equipe. A Liga online e o co-op usam a mesma conta; no co-op, até quatro jogadores com a
          mesma versão exploram o mundo compartilhado.
        </p>
        <p className="fine-print">
          Resumo do Guia do Jogador · PUE {release.guideVersion}; detalhes de placares e temporadas
          podem mudar entre versões — confira no menu Online do jogo.
        </p>
      </JourneySection>
    </>
  );
}

export function SecretsTopics({ onPokemon }) {
  return (
    <>
      <p className="info-note">
        Revele os detalhes de cada assunto quando quiser. Algumas pistas indicam locais e
        recompensas.
      </p>
      <JourneySection spoiler title="Eventos de Riolu e Ralts" image="sprites/447.png">
        <p>
          Os dois eventos acontecem uma vez por save. Para Riolu, explore a Grota do Rochedo na Rota
          3 sul. Para Ralts, siga as pistas da Pousada da Floresta até a Roda dos Cogumelos.
        </p>
        <div className="chapter-related">
          <button className="text-button" onClick={() => onPokemon(447)}>
            Ver Riolu
          </button>
          <button className="text-button" onClick={() => onPokemon(280)}>
            Ver Ralts
          </button>
        </div>
      </JourneySection>
      <JourneySection spoiler title="Articuno, Zapdos e Moltres" image="art/144.png">
        <p>
          Depois do confronto na Silph, cada ave aparece como chefe de nível 55 em seu habitat, com
          HP triplicado e dano 30% maior. A luta tem <strong>3 estágios</strong> (viradas a 66% e
          33% do HP): o campo elemental pune a cada 5 s quem é fraco ao elemento (5% do HP máximo)
          ou neutro (2,5%), a ave troca de golpes, chama dois reforços por estágio e marca ataques
          no chão — círculos vermelhos que explodem em cerca de 2 s. Leve Pokémon que resistam ao
          elemento e esquive dos círculos.
        </p>
        <p>
          As aves <strong>não podem ser capturadas</strong> (a bola é recusada). Ao derrotá-la pela
          primeira vez, você recebe um ovo garantido (choca em 1.280 passos, nível 5). Nas vitórias
          posteriores, a chance é de 20%. Se a ave for Shiny, o ovo também será. A ave volta após
          três dias de jogo; se o time estiver cheio, o ovo vai para o PC.
        </p>
        <div className="chapter-related">
          <button className="text-button" onClick={() => onPokemon(144)}>
            Ver Articuno
          </button>
          <button className="text-button" onClick={() => onPokemon(145)}>
            Ver Zapdos
          </button>
          <button className="text-button" onClick={() => onPokemon(146)}>
            Ver Moltres
          </button>
        </div>
      </JourneySection>
      <JourneySection
        spoiler
        title="Encontros únicos, fósseis e presentes"
        image="items/old-amber.png"
      >
        <ul>
          <li>
            Snorlax da Rota 16 acorda com a Poké Flute do Sr. Fuji. Se for derrotado sem capturar,
            volta dormindo após três dias de jogo; capturado, não volta. O da Rota 12 é só cena.
          </li>
          <li>
            No Mt. Moon, escolha Helix Fossil (Omanyte) ou Dome Fossil (Kabuto); depois de reviver o
            primeiro no laboratório de Cinnabar (nível 5), o cientista entrega o fóssil que sobrou.
            A Nádia entrega o Old Amber (Aerodactyl) após a luta do ginásio. Veios da Pedreira Velha
            também podem dar os três fósseis (cerca de 0,8% cada por veio).
          </li>
          <li>
            Prêmios de Pokémon do Game Corner de Celadon (fichas a ₽20): Abra nível 9 por 180,
            Clefairy 8 por 500, Dratini 18 por 2.800, Scyther 25 por 5.500 e Porygon 26 por 9.999
            fichas. O Porygon só vem daqui; o Up-Grade é vendido no 4º andar da loja de Celadon.
          </li>
          <li>
            Relicanth tem um encontro único nas Profundezas de Cerulean, acessíveis com mergulho; o
            nível acompanha o do seu Pokémon mais forte, respeitando o teto por insígnias.
          </li>
          <li>
            Mewtwo espera no covil da Caverna de Cerulean, mas só para quem já venceu a Liga: Blaine
            abre a passagem e luta ao seu lado contra o Nv. 90, que rebate Poké Bolas durante a
            luta. No fim do evento, uma única bola decide: captura garantida se você venceu a luta —
            e, se ele escapar, não volta. Mew aparece na cena final do evento, mas segue sem captura
            no jogo.
          </li>
        </ul>
        <p>
          <strong>Eventos aleatórios do mapa:</strong> ao ar livre (fora do Safári e do Platô
          Índigo), o primeiro surge após cerca de 2 min 30 s andando e os seguintes a cada 4 a 7
          minutos, ficando 5 minutos no mapa, com aviso de direção na tela. O brilho no chão dá um
          item sorteado (com 3+ insígnias, itens melhores); o surto traz 4 ou 5 de uma espécie pouco
          comum da zona; a árvore que balança derruba frutas, item em cerca de 15% das vezes ou um
          Pokémon escondido; e o caixeiro-viajante vende itens que a loja comum não tem, com estoque
          melhor a partir de 3 insígnias.
        </p>
        <p>
          <a href="#map">Consultar os destinos no mapa</a>
        </p>
      </JourneySection>
    </>
  );
}

export function ReleaseHighlights({ onExploration, onProgression }) {
  return (
    <JourneySection
      title={'Novidades desde a ' + release.guideVersion + ' até a ' + release.currentVersion}
      image="items/poke-ball.png"
    >
      <ul>
        <li>
          <strong>1.0.2</strong> — Lavender, Celadon e o Safári ganharam áreas, pedidos e novos
          interiores; Starmie virou montaria aquática; o co-op ganhou lutas conjuntas contra
          selvagens comuns.{' '}
          <button className="text-button" onClick={onExploration}>
            Ver Exploração
          </button>
        </li>
        <li>
          <strong>1.0.4</strong> — lutas mais longas: dano de golpe reduzido, vantagem de tipo
          suavizada e firmeza de 65% do HP por golpe; golpes de TM fortes das revanches ganharam
          nível mínimo. <a href="#tools/mechanics">Ver Mecânicas do PUE</a>
        </li>
        <li>
          <strong>1.0.6</strong> — Pokémon <strong>Alfa</strong> liderando manadas e
          caixeiro-viajante com estoque por tipo de lugar.{' '}
          <button className="text-button" onClick={onExploration}>
            Ver Exploração
          </button>
        </li>
        <li>
          <strong>Versões recentes (conferido na {release.currentVersion})</strong> — Habilidade
          Oculta rara em selvagens e herdável na creche, pesca com varas por profundidade, mergulho
          com 14 espécies e aviso de atualização dentro do jogo.{' '}
          <button className="text-button" onClick={onProgression}>
            Ver Progressão
          </button>
        </li>
      </ul>
      <p className="fine-print">
        Nem toda versão intermediária tem changelog público; esta lista reúne o que os arquivos do
        jogo {release.currentVersion} e o Guia do Jogador {release.guideVersion} sustentam, sem
        inventar data para o que não consta.
      </p>
      <h3>Discord, nuvem e cópia de segurança</h3>
      <p>
        No jogo, abra <strong>Opções → Conta</strong> para conectar o Discord. Com a conta
        vinculada, o jogo envia cópias dos três espaços de save. Em caso de progresso diferente em
        dois aparelhos, você escolhe qual versão manter.
      </p>
      <p>
        Use <strong>Saves na nuvem</strong> para baixar uma cópia. A cada gravação, o jogo também
        mantém a versão local anterior como arquivo .bak. No PC,{' '}
        <strong>Opções → Discord Status</strong> controla a exibição da atividade no perfil.
      </p>
    </JourneySection>
  );
}
