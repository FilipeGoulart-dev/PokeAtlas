import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Dumbbell, Leaf, RotateCcw, Swords } from 'lucide-react';
import { SuggestedMovesTabs } from './BuildSummary.jsx';
import {
  NATURES,
  STAT_KEYS,
  STAT_LABELS,
  STAT_SHORT,
  calcStat,
  natureInfo,
  perfectNatureId,
  suggestMoveSets,
} from '../teamBuilder.js';
import { availableBuildProfiles, buildForms, buildSubject, buildPreset, buildMoves, withCappedEv } from '../buildProfiles.js';
import { moveCatalogue } from '../moveCatalogue.js';

const clamp = (value, min, max) => {
  const n = Number.parseInt(value, 10);
  if (Number.isNaN(n)) return min;
  return Math.min(max, Math.max(min, n));
};

// A ficha usa um perfil coerente por padrão. A natureza histórica de espécime
// ideal pode ser aplicada separadamente, sem tratá-la como recomendação universal.
export default function PokemonBuildTab({ p, onOpenTeam }) {
  const [selection, setSelection] = useState({ id: p.id, form: '', profile: 'auto' });
  const formName = selection.id === p.id ? selection.form : '';
  const profile = selection.id === p.id ? selection.profile : 'auto';
  const subject = useMemo(() => buildSubject(p, formName), [p, formName]);
  const target = subject.pokemon;
  const base = useMemo(() => buildPreset(target, profile), [target, profile]);
  const idealId = useMemo(() => perfectNatureId(target.stats), [target]);
  const [natureId, setNatureId] = useState(base.nature.id);
  const [level, setLevel] = useState(50);
  const [ivs, setIvs] = useState(() => Object.fromEntries(STAT_KEYS.map((k) => [k, 31])));
  const [evs, setEvs] = useState(base.evs);

  useEffect(() => {
    setNatureId(base.nature.id);
    setEvs(base.evs);
    setIvs(Object.fromEntries(STAT_KEYS.map((k) => [k, 31])));
    setLevel(50);
  }, [p.id, base]);

  const nature = natureInfo(natureId);
  const moveData = useMemo(() => buildMoves(target, subject.form, moveCatalogue), [target, subject.form]);
  const allMoves = moveData.moves;
  const { primary, alternate } = useMemo(
    () => suggestMoveSets(target, base, allMoves),
    [target, base, allMoves],
  );
  const evTotal = STAT_KEYS.reduce((sum, k) => sum + (evs[k] || 0), 0);
  const isPreset = natureId === base.nature.id && STAT_KEYS.every(k=>evs[k]===base.evs[k]);
  const reset = () => {setNatureId(base.nature.id);setEvs(base.evs);setIvs(Object.fromEntries(STAT_KEYS.map(k=>[k,31])));};
  return (
    <section className="build-summary" aria-label={`Build recomendada para ${target.name}`}>
      {moveData.source === 'reference' && moveData.reference && (
        <p className="fine-print">
          Build de referência · golpes de {moveData.reference} (PokeAPI). As regras e a
          disponibilidade no PUE podem variar.
        </p>
      )}
      <div className="nature-sim-controls">
        {buildForms(p.id).length > 0 && <label className="nature-sim-field">
          <span>Forma da build</span>
          <select aria-label="Forma da build" value={formName} onChange={e=>setSelection({id:p.id,form:e.target.value,profile:'auto'})}>
            <option value="">Forma original</option>
            {buildForms(p.id).map(f=><option key={f.name} value={f.name}>{f.name}</option>)}
          </select>
        </label>}
        <label className="nature-sim-field">
          <span>Perfil estratégico</span>
          <select aria-label="Perfil estratégico" value={profile} onChange={e=>setSelection({id:p.id,form:formName,profile:e.target.value})}>
            {availableBuildProfiles(target).map(([id,label])=><option key={id} value={id}>{label}</option>)}
          </select>
        </label>
      </div>
      <div className="build-headline">
        <span className="build-role">
          <Swords size={14} /> {base.role.label}
        </span>
        <span className="build-nature" title={nature.effect}>
          <Leaf size={14} /> {nature.name}
          <small>{nature.effect}</small>
        </span>
        <span className="build-focus">
          <Dumbbell size={14} /> EVs sugeridos:{' '}
          {STAT_KEYS.filter((k) => base.evs[k])
            .map((k) => `${base.evs[k]} ${STAT_SHORT[k]}`)
            .join(' / ')}
        </span>
      </div>
      <p className="build-role-summary">{base.role.summary}</p>

      <div className="nature-sim-controls">
        <label className="nature-sim-field">
          <span>Natureza</span>
          <select
            value={natureId}
            onChange={(e) => setNatureId(e.target.value)}
            aria-label="Natureza do simulador"
          >
            {Object.entries(NATURES).map(([id, n]) => (
              <option key={id} value={id}>
                {n.name}
                {n.up ? ` (+${STAT_LABELS[n.up]}, −${STAT_LABELS[n.down]})` : ' (neutra)'}
                {id === base.nature.id ? ' ★' : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="nature-sim-field nature-sim-level">
          <span>Nível</span>
          <input
            type="number"
            min="1"
            max="100"
            value={level}
            onChange={(e) => setLevel(clamp(e.target.value, 1, 100))}
            aria-label="Nível do simulador"
          />
        </label>
        <button type="button" className="text-button" onClick={reset}>
          <RotateCcw size={14} /> Restaurar perfil sugerido
        </button>
      </div>
      <p className="fine-print" role="note">
        {isPreset ? 'Natureza e EVs alinhados ao perfil selecionado.' : 'Ajuste personalizado: os golpes sugeridos continuam seguindo o perfil selecionado.'}
      </p>
      <p className="fine-print">
        <span>Natureza histórica de espécime ideal (resgate/NPC):</span>{' '}<strong>{NATURES[idealId].name}</strong>{' '}
        <button type="button" className="text-button" onClick={()=>setNatureId(idealId)}>Experimentar natureza histórica</button>
      </p>
      <p className="fine-print">Regra de referência histórica, não uma melhor natureza universal. O código-base atual não está disponível para confirmar todos os detalhes.</p>
      <p className="fine-print">IV 31 é uma referência para maximizar atributos, não uma garantia de obtenção. IVs específicos dependem de mecânicas e golpes comprovados.</p>
      {target.stats.HP===1 && <p className="fine-print">Wonder Guard: HP sempre 1 na descrição do jogo; investir em HP não aumenta esse atributo.</p>}
      {target.id===132 && <p className="fine-print">Transform está no catálogo; os atributos copiados não foram revalidados no código-base atual.</p>}

      <table className="build-stats nature-sim-stats">
        <thead>
          <tr>
            <th>Atributo</th>
            <th>Base</th>
            <th>IV</th>
            <th>EV</th>
            <th>Nv. {level}</th>
          </tr>
        </thead>
        <tbody>
          {STAT_KEYS.map((key) => {
            const up = nature.up === key;
            const down = nature.down === key;
            return (
              <tr key={key} className={evs[key] >= 128 ? 'is-focus' : ''}>
                <th scope="row">
                  {STAT_LABELS[key]}
                  {up && (
                    <span className="nature-up" title="Natureza aumenta 10%">
                      ▲
                    </span>
                  )}
                  {down && (
                    <span className="nature-down" title="Natureza reduz 10%">
                      ▼
                    </span>
                  )}
                </th>
                <td>{target.stats[key]}</td>
                <td>
                  <input
                    className="nature-sim-input"
                    type="number"
                    min="0"
                    max="31"
                    value={ivs[key]}
                    aria-label={`IV de ${STAT_LABELS[key]}`}
                    onChange={(e) =>
                      setIvs((prev) => ({ ...prev, [key]: clamp(e.target.value, 0, 31) }))
                    }
                  />
                </td>
                <td>
                  <input
                    className="nature-sim-input"
                    type="number"
                    min="0"
                    max="252"
                    step="1"
                    value={evs[key]}
                    aria-label={`EV de ${STAT_LABELS[key]}`}
                    onChange={(e) =>
                      setEvs((prev) => withCappedEv(prev, key, e.target.value))
                    }
                  />
                </td>
                <td>
                  <strong>
                    {calcStat(key, target.stats[key], {
                      level,
                      iv: ivs[key],
                      ev: evs[key],
                      nature: natureId,
                    })}
                  </strong>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={`fine-print${evTotal > 510 ? ' nature-sim-over' : ''}`} role="note">
        Total de EVs: {evTotal}/510 · limite de 252 por atributo.
      </p>

      {primary.length > 0 || alternate.length > 0 ? (
        <>
          <h4 className="build-subtitle">Golpes sugeridos</h4>
          <SuggestedMovesTabs primary={primary} alternate={alternate} />
          <p className="fine-print">
            {moveData.source === 'pue-form-level'
              ? 'Sugestões desta forma usam apenas os golpes por nível revalidados; os extras históricos não foram incluídos.'
              : moveData.source === 'pue'
              ? 'As sugestões mantêm o conjunto histórico de golpes da ferramenta (PUE 1.0.14; níveis revalidados em 1.4.0c). A nova compatibilidade informativa não foi incluída nas recomendações. A obtenção, combinação e legalidade não estão confirmadas.'
              : `As duas abas usam o learnset de referência (${moveData.reference ?? 'FR/LG'}), porque ${p.name} não está no dataset de golpes do PUE auditado. Elas acompanham o perfil da natureza escolhida (físico ou especial).`}
          </p>
        </>
      ) : (
        <p className="fine-print">
          Sem sugestão automática. Consulte os golpes disponíveis na ficha.
        </p>
      )}
      <ul className="build-reasons">
        {[...base.reasons, ...base.notes].map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      {onOpenTeam && (
        <button className="text-button build-open-team" onClick={onOpenTeam}>
          {subject.form ? 'Abrir espécie original no Montador de Equipe' : 'Abrir no Montador de Equipe'} <ArrowRight size={15} />
        </button>
      )}
      <p className="fine-print">
        Estimativa com a fórmula histórica da ferramenta (+10%/−10% de natureza). A fórmula completa do PUE 1.4.0c não foi revalidada. A velocidade em tempo real influencia mobilidade, preparo e esquiva; não garante agir primeiro.
      </p>
    </section>
  );
}
