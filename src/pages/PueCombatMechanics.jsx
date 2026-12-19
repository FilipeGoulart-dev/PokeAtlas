import { CloudSun, Footprints, Shield, Target, Users, Zap } from 'lucide-react';
import release from '../data/pue-release.json' with { type: 'json' };

function MechanicCard({ title, icon: Icon, children }) {
  return (
    <section className="battle-mechanic-card">
      <h3>
        <Icon size={20} aria-hidden="true" />
        {title}
      </h3>
      {children}
    </section>
  );
}

export default function PueCombatMechanics() {
  return (
    <>
      <h2 className="battle-mechanics-title">
        Mecânicas do PUE {release.guideVersion} · dano conferido com o PUE {release.currentVersion}
      </h2>
      <div className="battle-mechanics-grid">
        <MechanicCard title="Controles e esquiva" icon={Footprints}>
          <p>
            No teclado, use <kbd>W</kbd>
            <kbd>A</kbd>
            <kbd>S</kbd>
            <kbd>D</kbd> para andar e <kbd>Shift</kbd> enquanto se move para esquivar. No controle,
            use o analógico esquerdo e <kbd>LB</kbd>. No celular, use os botões de movimento e
            esquiva na tela.
          </p>
          <p>
            Use <kbd>Espaço</kbd> ou <kbd>RB</kbd> para decolar e pousar com Pokémon voadores. Os
            botões dos quatro golpes variam com o esquema de mira escolhido. No controle, são{' '}
            <kbd>A</kbd>, <kbd>B</kbd>, <kbd>X</kbd> e <kbd>Y</kbd>.
          </p>
          <p>
            A esquiva gasta cerca de 20% do vigor, com mínimo de 12 pontos, protege por cerca de 0,2
            s e tem recarga de 0,7 s. Esquivas repetidas em sequência custam mais.
          </p>
        </MechanicCard>
        <MechanicCard title="PP, vigor e recarga" icon={Zap}>
          <p>
            Os golpes compartilham a reserva de PP do Pokémon. Ela se recupera fora da luta, no
            Centro Pokémon ou com itens. Sem PP, sobra Struggle.
          </p>
          <p>
            O vigor se recupera na luta. Esgotá-lo pode deixar o Pokémon exausto por dois segundos.
            Cada golpe tem sua própria recarga e normalmente impõe uma espera global de 0,5 s.
            Golpes de prioridade podem furar essa pausa.
          </p>
          <p>
            Cada kit tem até quatro golpes. Ao alcançar Nível de Treinador 10, use <kbd>,</kbd> ou{' '}
            <kbd>.</kbd> no teclado para alternar de kit.
          </p>
          <p>
            <a href="#moves">Consultar o catálogo de golpes</a> ·{' '}
            <a href="#items">Consultar itens de recuperação</a>
          </p>
        </MechanicCard>
        <MechanicCard title="Captura e Poké Bolas" icon={Target}>
          <p>
            Use uma bola pelo atalho rápido contra um selvagem. Reduza o HP do alvo e aplique um
            status para melhorar as chances. Sono e congelamento multiplicam a chance por 2,5.
            Paralisia, veneno e queimadura multiplicam por 1,5.
          </p>
          <p>
            Great Ball e Ultra Ball têm multiplicadores de 1,5 e 2. A Net Ball vale 3 contra Água e
            Inseto. A Nest Ball favorece alvos de nível baixo, e a Master Ball garante a captura
            quando o encontro aceita bolas.
          </p>
          <p>
            <a href="#items">Ver as Poké Bolas</a> · <a href="#map">Encontrar Pokémon no mapa</a>
          </p>
        </MechanicCard>
        <MechanicCard title="Status, atributos e clima" icon={CloudSun}>
          <ul>
            <li>
              Queimadura, veneno e veneno forte duram 15 s. Paralisia dura 5 s, confusão dura 4 s,
              sono pode durar até 3,5 s e congelamento até 3 s.
            </li>
            <li>
              Ao sair de sono, paralisia ou congelamento, o Pokémon ganha 8 s de resistência aos
              três efeitos.
            </li>
            <li>Os estágios dos atributos vão de −6 a +6. São reiniciados ao sair de campo.</li>
            <li>
              Chuva, sol, tempestade de areia e granizo duram 25 s quando acionados por golpes.
              Reflect e Light Screen duram 20 s.
            </li>
          </ul>
          <p>
            <a href="#pokedex">Consultar tipos e habilidades na Pokédex</a>
          </p>
        </MechanicCard>
        <MechanicCard title="Dano mais longo (desde a 1.0.4)" icon={Shield}>
          <p>
            Como os golpes recarregam em 1 a 2,5 s, o dano de golpe é reduzido para a luta durar: o
            dano calculado é multiplicado por <strong>0,65</strong> e a vantagem de tipo é suavizada
            — 2× vira cerca de 1,6×, 4× vira cerca de 2,56× e 0,5× vira 0,625×.
          </p>
          <p>
            Além disso, vale a <strong>firmeza</strong>: um único golpe tira no máximo{' '}
            <strong>65% do HP máximo</strong> do alvo, salvo quando o atacante está mais de 8 níveis
            acima. Golpes de dano fixo (Dragon Rage, Sonic Boom, Seismic Toss e Night Shade) só
            recebem o multiplicador de 0,65; golpes de metade da vida, como Super Fang, só respeitam
            o teto; OHKO e Endeavor ficam fora da regra.
          </p>
          <p>O simulador do PokéAtlas já aplica essa regra nas estimativas de dano.</p>
        </MechanicCard>
        <MechanicCard title="Smokescreen e luta no co-op" icon={Users}>
          <p>
            Fique parado por 1 s na própria fumaça, com adversários a pelo menos 2 m, para se
            ocultar por até 4 s. Golpear, receber dano, sair da fumaça ou deixar um adversário
            chegar muito perto encerra a ocultação. Golpes em área ainda acertam. Essa regra vale em
            lutas locais e no co-op contra selvagens.
          </p>
          <p>
            Para compartilhar um mundo, abra <strong>Online → Compartilhar mundo</strong>. Até
            quatro jogadores com a mesma versão podem explorar juntos. Quando alguém do grupo inicia
            uma luta contra um selvagem comum a até 20 m, um segundo jogador entra com seu primeiro
            Pokémon saudável.
          </p>
          <p>
            Cada jogador recebe seu próprio XP e mantém o HP do final da luta. Só quem iniciou pode
            capturar, e quem entrou como convidado não pode trocar à vontade nem usar itens na luta.
          </p>
        </MechanicCard>
      </div>
    </>
  );
}
