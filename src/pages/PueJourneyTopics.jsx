import JourneySection from '../components/JourneySection.jsx';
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
          {rows.map(([name, ...values]) => (
            <tr key={name}>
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

const percent = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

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
          Interaja com os veios usando <kbd>E</kbd>. Tenha um Pokémon saudável, pois alguns veios
          iniciam uma emboscada. A reposição ocorre após 30 minutos reais.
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
        <ReferenceTable
          caption="Receitas do piquenique"
          columns={['Prato', 'Requisito', 'Ingredientes', 'Cura imediata', 'Bônus']}
          rows={recipes}
        />
        <p>
          Sabores picante, azedo, doce, seco e amargo favorecem Ataque, Defesa, Velocidade, Ataque
          Especial e Defesa Especial, respectivamente.
        </p>
        <p>
          <a href="#items">Consultar ingredientes e locais de compra</a>
        </p>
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
          Em campo aberto podem surgir brilhos no chão, árvores com um ponto de interrogação e
          surtos de selvagens. Em resgates, vença o grupo atacante ou trate o Pokémon ferido com um
          item adequado. Com amizade a partir de 50, é possível oferecer uma bola ao Pokémon amigo.
        </p>
        <p>
          <a href="#map">Consultar o mapa</a> · <a href="#shiny">Abrir Caça Shiny</a>
        </p>
      </JourneySection>
    </>
  );
}

export function ProgressionTopics() {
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
          entre lutas. Líderes aceitam uma por semana. Um dia do jogo equivale a 72 minutos jogados.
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
      <TalentPlanner />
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
          Depois do confronto na Silph, cada ave aparece como chefe de nível 55 em seu habitat. Ao
          derrotá-la pela primeira vez, você recebe um ovo. Nas vitórias posteriores, a chance é de
          20%. Se a ave for Shiny, o ovo também será.
        </p>
        <p>A ave volta após três dias de jogo. Se o time estiver cheio, o ovo vai para o PC.</p>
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
            Snorlax da Rota 16 acorda com a Poké Flute. Se for derrotado, volta após três dias de
            jogo.
          </li>
          <li>Reviva Helix Fossil, Dome Fossil e Old Amber no laboratório de Cinnabar.</li>
          <li>Porygon é um prêmio do Game Corner de Celadon por 9.999 fichas.</li>
          <li>
            Relicanth tem um encontro único nas Profundezas de Cerulean, acessíveis com mergulho.
          </li>
          <li>Mew e Mewtwo seguem indisponíveis no PUE {release.guideVersion}.</li>
        </ul>
        <p>
          <a href="#map">Consultar os destinos no mapa</a>
        </p>
      </JourneySection>
    </>
  );
}

export function ReleaseHighlights({ onExploration, onProgression }) {
  return (
    <JourneySection title={'Novidades da ' + release.guideVersion} image="items/poke-ball.png">
      <ul>
        <li>
          Lavender, Celadon e o Safári ganharam áreas, pedidos e novos interiores.{' '}
          <button className="text-button" onClick={onExploration}>
            Ver Exploração
          </button>
        </li>
        <li>
          Starmie virou montaria aquática, e Vontade e Aversão foram ajustadas.{' '}
          <button className="text-button" onClick={onProgression}>
            Ver Progressão
          </button>
        </li>
        <li>
          O co-op ganhou lutas conjuntas contra selvagens comuns, e Smokescreen pode ocultar quem
          lançou a fumaça. <a href="#tools/mechanics">Ver Mecânicas do PUE</a>
        </li>
      </ul>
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
