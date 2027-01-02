import { getAtlasStorage } from '../atlasStorage.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Calculator,
  ChefHat,
  ClipboardList,
  Clock,
  Dna,
  Fish,
  FlaskConical,
  Globe,
  Hammer,
  KeyRound,
  Leaf,
  Package,
  Pickaxe,
  Repeat,
  Search,
  Sparkles,
  Store,
  Users,
  Wrench,
} from 'lucide-react';
import ColetaAreasSection from './ColetaAreasSection.jsx';
import { MATERIALS, PROFESSIONS, RECIPES } from '../data/pueProfessionsData.js';
import {
  craftsNeeded,
  xpToNext,
  externalById,
  flattenRequirements,
  stepStatus,
  supplierStatus,
} from '../professions.js';
import { PUE_ITEM_ART } from '../data/pueItemArt.js';
import { PROFESSION_ART } from '../data/professionArt.js';
import { PROFESSION_ITEM_ART } from '../data/professionItemArt.js';
import { PUE_ITEM_ART_CATALOGUE } from '../data/pueItemArtCatalogue.js';
import { formatNumber, getStoredLang } from '../i18n.js';
import { resolveBallOutputName } from '../ballNames.js';
import './ProfessionsPage.css';

// Profissões (#profissoes): guia das 8 profissões do PUE e a Mesa de
// Profissões, que achata qualquer receita na lista somada de materiais.
// Dados e lógica vêm do contrato do back-end (pueProfessionsData.js +
// professions.js); esta página é só apresentação e interação.

const MINE_KEY = 'pokeatlas-professions-mine';

// Materiais que só surgem por chance (bônus de coleta / captura de Alfa):
// nunca entram como quantidade garantida na Mesa.
const CHANCE_MATERIAL_IDS = new Set(['gem_dust', 'rare_dna']);
// O Fornecedor nunca vende estes, com selo explícito na Mesa.
const SUPPLIER_NEVER_IDS = new Set([
  'gold_ore',
  'meteor_shard',
  'black_apricorn',
  'moon_flower',
  'dna_sample',
  'rare_dna',
]);

const PROFESSION_ICONS = {
  mineracao: Pickaxe,
  botanica: Leaf,
  tecnico: Wrench,
  boticario: FlaskConical,
  artesao: Hammer,
  geneticista: Dna,
  culinaria: ChefHat,
  pesca: Fish,
};
const TYPE_ICONS = { coleta: Pickaxe, producao: Hammer, livre: Sparkles };
const TYPE_LABEL = { coleta: 'Coleta', producao: 'Produção', livre: 'Livre' };

const GUIDE_CARDS = [
  {
    Icone: KeyRound,
    titulo: 'Desbloqueio: a Pokédex',
    texto:
      'As profissões desbloqueiam assim que você recebe a Pokédex. A partir daí, coletar e fabricar já rendem XP de profissão.',
  },
  {
    Icone: Users,
    titulo: 'Duas profissões principais',
    texto:
      'Você escolhe 2 profissões principais entre Mineração, Botânica, Técnico, Boticário, Artesão e Geneticista. Elas dividem o seu foco: o que não for da sua profissão, o Fornecedor pode cobrir.',
  },
  {
    Icone: Sparkles,
    titulo: 'Culinária e Pesca são livres',
    texto:
      'Culinária e Pesca não ocupam vaga de profissão principal: todo treinador pode cozinhar e pescar, do nível 1 ao 50.',
  },
  {
    Icone: Award,
    titulo: 'Níveis 1 a 50 e ranks',
    texto:
      'Cada profissão sobe do nível 1 ao 50, avançando de rank de Aprendiz a Grão-mestre conforme o XP de fabricação e coleta.',
  },
  {
    Icone: Globe,
    titulo: 'Fabricar em qualquer lugar',
    texto:
      'Não existe bancada: com os materiais na mochila, você fabrica onde estiver. A única exceção é durante uma batalha.',
  },
  {
    Icone: Repeat,
    titulo: 'Trocar de profissão',
    texto:
      'A primeira troca é grátis; as posteriores custam ₽10.000. Cada abandono inicia 6 horas jogadas de espera, inclusive o primeiro. O XP fica guardado e volta se você retomar a profissão.',
  },
];

// Duplas recomendadas oficiais (nomes resolvidos nos dados quando possível).
const DUOS = [
  {
    ids: ['botanica', 'boticario'],
    nomes: [
      { pt: 'Botânica', en: 'Botany' },
      { pt: 'Boticário', en: 'Apothecary' },
    ],
    beneficio: { pt: 'O começo mais simples', en: 'The simplest start' },
  },
  {
    ids: ['mineracao', 'artesao'],
    nomes: [
      { pt: 'Mineração', en: 'Mining' },
      { pt: 'Artesão', en: 'Artisan' },
    ],
    beneficio: { pt: 'Pedras e evolução', en: 'Stones and evolution' },
  },
  {
    ids: ['mineracao', 'tecnico'],
    nomes: [
      { pt: 'Mineração', en: 'Mining' },
      { pt: 'Técnico', en: 'Technician' },
    ],
    beneficio: { pt: 'Captura', en: 'Capture' },
  },
  {
    ids: ['boticario', 'geneticista'],
    nomes: [
      { pt: 'Boticário', en: 'Apothecary' },
      { pt: 'Geneticista', en: 'Geneticist' },
    ],
    beneficio: { pt: 'Treino e ovos', en: 'Training and eggs' },
  },
];

const normalize = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase();

function ItemIcon({ id, size = 40 }) {
  const src = PUE_ITEM_ART[id] ?? PUE_ITEM_ART_CATALOGUE[id] ?? PROFESSION_ITEM_ART[id];
  if (src) {
    return (
      <img className="prof-item-icon" src={src} alt="" loading="lazy" width={size} height={size} />
    );
  }
  // Sem arte ainda: slot provisório no mesmo tamanho/padrão visual.
  return (
    <span
      className="prof-item-icon is-placeholder"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Package size={Math.round(size * 0.55)} />
    </span>
  );
}

function loadMine() {
  try {
    const raw = getAtlasStorage()?.getItem(MINE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object') {
      const slot = (value) => ({
        id: typeof value?.id === 'string' ? value.id : '',
        level: Math.min(50, Math.max(1, Number(value?.level) || 1)),
      });
      return { a: slot(parsed.a), b: slot(parsed.b) };
    }
  } catch {
    // Sem armazenamento disponível: vale só para a sessão.
  }
  return { a: { id: '', level: 1 }, b: { id: '', level: 1 } };
}

export default function ProfessionsPage({ section }) {
  const [lang] = useState(() => getStoredLang());
  const L = lang === 'en' ? 'en' : 'pt';
  const pick = (nome) => nome?.[L] ?? nome?.pt ?? '';
  // Bolas de captura: nome em inglês nos dois idiomas (ballNames.js);
  // os quatro pontos da Mesa (grade, sugestões, cabeçalho e select da
  // calculadora) passam por aqui, então o override cobre todos.
  const outputName = (recipe) =>
    resolveBallOutputName(recipe.sai, MATERIALS[recipe.sai]?.nome ?? recipe.saiNome);
  const fmt = (value) => formatNumber(value, lang);

  const professionById = useMemo(
    () => new Map(PROFESSIONS.map((profession) => [profession.id, profession])),
    [],
  );
  const recipeByOutput = useMemo(() => new Map(RECIPES.map((recipe) => [recipe.sai, recipe])), []);
  const mainProfessions = useMemo(
    () => PROFESSIONS.filter((profession) => profession.tipo !== 'livre'),
    [],
  );

  // ---- Mesa -------------------------------------------------------------
  const [query, setQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedRecipeId, setSelectedRecipeId] = useState(() => RECIPES[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const selectedRecipe = useMemo(
    () => RECIPES.find((recipe) => recipe.id === selectedRecipeId) ?? null,
    [selectedRecipeId],
  );
  const suggestions = useMemo(() => {
    const needle = normalize(query);
    // Campo vazio (ao focar/clicar): lista todas as receitas, para quem
    // não sabe o nome do item; a lista tem max-height com rolagem.
    if (!needle) return RECIPES;
    return RECIPES.filter((recipe) => {
      const nome = outputName(recipe);
      // O nome PT antigo das bolas (saiNome.pt, ex.: "Poké Bola") segue
      // como apelido oculto da busca: encontra a receita, mas o que se
      // exibe é o nome em inglês resolvido por outputName.
      return (
        normalize(nome?.pt).includes(needle) ||
        normalize(nome?.en).includes(needle) ||
        normalize(recipe.saiNome?.pt).includes(needle) ||
        normalize(recipe.saiNome?.en).includes(needle)
      );
    }).slice(0, 8);
  }, [query]);

  // ---- Grade navegável ----------------------------------------------------
  const [browseFilter, setBrowseFilter] = useState('');
  const resultRef = useRef(null);
  const browseProfessions = useMemo(
    () =>
      PROFESSIONS.filter((profession) => RECIPES.some((recipe) => recipe.prof === profession.id)),
    [],
  );
  const sortedRecipes = useMemo(() => {
    const order = new Map(PROFESSIONS.map((profession, index) => [profession.id, index]));
    return [...RECIPES].sort(
      (a, b) =>
        (order.get(a.prof) ?? 0) - (order.get(b.prof) ?? 0) || (a.nivel ?? 0) - (b.nivel ?? 0),
    );
  }, []);
  const browseRecipes = useMemo(
    () =>
      browseFilter ? sortedRecipes.filter((recipe) => recipe.prof === browseFilter) : sortedRecipes,
    [browseFilter, sortedRecipes],
  );
  const flat = useMemo(
    () => (selectedRecipe ? flattenRequirements(selectedRecipe.id, qty) : []),
    [selectedRecipe, qty],
  );
  const crafts = selectedRecipe
    ? Math.max(1, Math.ceil(qty / Math.max(1, selectedRecipe.n || 1)))
    : 0;

  // ---- Minhas profissões --------------------------------------------------
  const [mine, setMine] = useState(loadMine);
  useEffect(() => {
    try {
      getAtlasStorage()?.setItem(MINE_KEY, JSON.stringify(mine));
    } catch {
      // Sem armazenamento: o filtro vale só para a sessão.
    }
  }, [mine]);
  const myLevels = useMemo(() => {
    const levels = {};
    for (const slot of [mine.a, mine.b]) {
      if (slot.id) levels[slot.id] = slot.level;
    }
    return levels;
  }, [mine]);
  const myIds = useMemo(() => Object.keys(myLevels), [myLevels]);
  const mineActive = myIds.length > 0;

  const resolveStatus = (row) => {
    try {
      const status = stepStatus(row, myLevels);
      if (['ready', 'level-up', 'not-yours', 'free', 'external'].includes(status)) return status;
    } catch {
      // Contrato indisponível: cai para a derivação local abaixo.
    }
    if (row.kind === 'external' || !row.prof) return 'external';
    if (professionById.get(row.prof)?.tipo === 'livre') return 'free';
    if (!(row.prof in myLevels)) return 'not-yours';
    return myLevels[row.prof] >= (row.nivel ?? 0) ? 'ready' : 'level-up';
  };

  // ---- Calculadora de XP --------------------------------------------------
  const [xpProf, setXpProf] = useState(() => RECIPES[0]?.prof ?? '');
  const xpRecipes = useMemo(() => RECIPES.filter((recipe) => recipe.prof === xpProf), [xpProf]);
  const [xpRecipeId, setXpRecipeId] = useState(() => RECIPES[0]?.id ?? null);
  const xpRecipe = xpRecipes.find((recipe) => recipe.id === xpRecipeId) ?? xpRecipes[0] ?? null;
  const [fromLevel, setFromLevel] = useState(1);
  const [xpResidual, setXpResidual] = useState(0);
  const [targetLevel, setTargetLevel] = useState(10);
  const xpResult = useMemo(() => {
    if (!xpRecipe || targetLevel <= fromLevel) return null;
    try {
      return craftsNeeded(xpRecipe.id, fromLevel, targetLevel, xpResidual);
    } catch {
      return null;
    }
  }, [xpRecipe, fromLevel, targetLevel, xpResidual]);

  const selectRecipe = (recipe) => {
    setSelectedRecipeId(recipe.id);
    setQuery(pick(outputName(recipe)));
    setShowSuggestions(false);
  };

  const selectRecipeAndScroll = (recipe) => {
    selectRecipe(recipe);
    // Depois da seleção renderizar, leva o resultado à vista (sem quebrar
    // se ele já estiver visível ou ainda não existir no DOM).
    window.setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const setMineSlot = (slot, patch) =>
    setMine((current) => ({ ...current, [slot]: { ...current[slot], ...patch } }));

  useEffect(() => {
    const heading = document.getElementById('profissoes/' + section);
    if (heading) {
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    }
  }, [section]);

  return (
    <section className="prof-page">
      <header className="prof-hero">
        <span className="prof-kicker">
          <Hammer size={15} /> PROFISSÕES · GUIA E MESA DE TRABALHO
        </span>
        <h1>Profissões</h1>
        <p>
          Oito profissões para coletar e fabricar tudo o que a jornada pede: minérios, plantas,
          Pokébolas, remédios, pratos e até itens de DNA. Nesta página você conhece cada uma e usa a{' '}
          <strong>Mesa de Profissões</strong> para saber exatamente o que juntar antes de fabricar
          qualquer item.
        </p>
        <nav className="prof-shortcuts" aria-label="Seções de Profissões">
          <a href="#profissoes/mesa">
            <Hammer size={16} /> Mesa de Profissões
          </a>
          <a href="#profissoes/minhas">
            <Users size={16} /> Minhas profissões
          </a>
          <a href="#profissoes/coleta">
            <Globe size={16} /> Coleta por área
          </a>
          <a href="#profissoes/guia">
            <ClipboardList size={16} /> Como funciona
          </a>
        </nav>
      </header>

      <h2 className="prof-h2 prof-section-target" id="profissoes/guia" tabIndex={-1}>
        <ClipboardList size={19} /> Guia rápido: como funciona
      </h2>
      <div className="prof-guide-grid">
        {GUIDE_CARDS.map(({ Icone, titulo, texto }) => (
          <article key={titulo} className="prof-guide-card">
            <h3>
              <Icone size={16} /> {titulo}
            </h3>
            <p>{texto}</p>
          </article>
        ))}
      </div>

      <h2 className="prof-h2">
        <Users size={19} /> As 8 profissões
      </h2>
      <div className="prof-grid">
        {PROFESSIONS.map((profession) => {
          const Icone = PROFESSION_ICONS[profession.id] ?? TYPE_ICONS[profession.tipo] ?? Hammer;
          const recipeCount = RECIPES.filter((recipe) => recipe.prof === profession.id).length;
          const materialCount = Object.values(MATERIALS).filter(
            (material) => material.prof === profession.id,
          ).length;
          return (
            <article
              key={profession.id}
              className="prof-card"
              style={{ '--prof-cor': profession.cor }}
            >
              <div className="prof-card-head">
                <span className="prof-card-icon" aria-hidden="true">
                  {PROFESSION_ART[profession.id] ? (
                    <img src={PROFESSION_ART[profession.id]} alt="" width={30} height={30} />
                  ) : (
                    <Icone size={20} />
                  )}
                </span>
                <h3>{pick(profession.nome)}</h3>
                <span className={`prof-badge is-${profession.tipo}`}>
                  {profession.tipo === 'livre'
                    ? `${TYPE_LABEL[profession.tipo]} · não ocupa vaga`
                    : TYPE_LABEL[profession.tipo]}
                </span>
              </div>
              <p className="prof-card-desc">{pick(profession.desc)}</p>
              <p className="prof-card-count">
                {`${recipeCount} receitas · ${materialCount} materiais`}
              </p>
            </article>
          );
        })}
      </div>

      <h2 className="prof-h2 prof-section-target" id="profissoes/mesa" tabIndex={-1}>
        <Hammer size={19} /> Mesa de Profissões
      </h2>
      <p className="prof-lead">
        Escolha um item fabricável e a quantidade: a Mesa achata a receita inteira, somando os
        materiais de todas as etapas, inclusive os intermediários que você precisa fabricar antes.
      </p>
      <div className="prof-mesa-controls">
        <div className="prof-search">
          <label className="prof-field-label" htmlFor="prof-search-input">
            Item fabricável
          </label>
          <div className="prof-search-box">
            <Search size={15} aria-hidden="true" />
            <input
              id="prof-search-input"
              type="search"
              role="combobox"
              aria-expanded={showSuggestions && suggestions.length > 0}
              aria-controls="prof-suggestions"
              aria-label="Buscar item fabricável pelo nome"
              placeholder="Buscar item fabricável…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && suggestions.length > 0) {
                  event.preventDefault();
                  selectRecipe(suggestions[0]);
                }
                if (event.key === 'Escape') setShowSuggestions(false);
              }}
            />
          </div>
          {showSuggestions && suggestions.length > 0 && (
            <ul className="prof-suggestions" id="prof-suggestions" role="listbox">
              {suggestions.map((recipe) => {
                return (
                  <li key={recipe.id} role="option" aria-selected={recipe.id === selectedRecipeId}>
                    <button type="button" onClick={() => selectRecipe(recipe)}>
                      <ItemIcon id={recipe.sai} size={32} />
                      <span>
                        <strong>{pick(outputName(recipe))}</strong>
                        <small>{`Nível ${recipe.nivel}`}</small>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <label className="prof-qty">
          <span className="prof-field-label">Quantidade</span>
          <input
            type="number"
            min="1"
            max="999"
            aria-label="Quantidade desejada do item"
            value={qty}
            onChange={(event) =>
              setQty(Math.min(999, Math.max(1, Number(event.target.value) || 1)))
            }
          />
        </label>
      </div>

      <div className="prof-browse">
        <h3>Navegar pelos itens</h3>
        <p className="prof-browse-note">Não sabe o nome? Toque em um item para ver os materiais.</p>
        <div className="prof-browse-chips">
          <button
            type="button"
            className={`prof-chip${browseFilter === '' ? ' is-active' : ''}`}
            aria-pressed={browseFilter === ''}
            onClick={() => setBrowseFilter('')}
          >
            Todas
          </button>
          {browseProfessions.map((profession) => (
            <button
              key={profession.id}
              type="button"
              className={`prof-chip${browseFilter === profession.id ? ' is-active' : ''}`}
              style={{ '--prof-cor': profession.cor }}
              aria-pressed={browseFilter === profession.id}
              onClick={() => setBrowseFilter(profession.id)}
            >
              {pick(profession.nome)}
            </button>
          ))}
        </div>
        <div className="prof-browse-grid">
          {browseRecipes.map((recipe) => {
            const profession = professionById.get(recipe.prof);
            const isSelected = recipe.id === selectedRecipeId;
            return (
              <button
                key={recipe.id}
                type="button"
                className={`prof-browse-card${isSelected ? ' is-selected' : ''}`}
                style={{ '--prof-cor': profession?.cor }}
                aria-pressed={isSelected}
                onClick={() => selectRecipeAndScroll(recipe)}
              >
                <ItemIcon id={recipe.sai} size={44} />
                <span className="prof-browse-name">{pick(outputName(recipe))}</span>
                <small>{`Nível ${recipe.nivel}`}</small>
              </button>
            );
          })}
        </div>
      </div>

      <div className="prof-mine">
        <h3 className="prof-section-target" id="profissoes/minhas" tabIndex={-1}>
          <Users size={16} /> Minhas profissões
        </h3>
        <p className="prof-mine-note">
          Informe suas duas profissões principais e o nível de cada uma: a Mesa marca cada etapa
          como sua, pendente de nível ou fora das suas profissões, e o Fornecedor passa a vender só
          o que não é da sua profissão. Fica salvo neste aparelho.
        </p>
        <div className="prof-mine-grid">
          {['a', 'b'].map((slot, index) => (
            <div key={slot} className="prof-mine-slot">
              <label>
                {index === 0 ? 'Profissão principal 1' : 'Profissão principal 2'}
                <select
                  aria-label={index === 0 ? 'Profissão principal 1' : 'Profissão principal 2'}
                  value={mine[slot].id}
                  onChange={(event) => setMineSlot(slot, { id: event.target.value })}
                >
                  <option value="">Nenhuma</option>
                  {mainProfessions.map((profession) => (
                    <option key={profession.id} value={profession.id}>
                      {pick(profession.nome)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Nível
                <input
                  type="number"
                  min="1"
                  max="50"
                  aria-label={`Nível da profissão principal ${index + 1}`}
                  value={mine[slot].level}
                  disabled={!mine[slot].id}
                  onChange={(event) =>
                    setMineSlot(slot, {
                      level: Math.min(50, Math.max(1, Number(event.target.value) || 1)),
                    })
                  }
                />
              </label>
            </div>
          ))}
        </div>
      </div>

      {selectedRecipe ? (
        <div className="prof-result" ref={resultRef}>
          <div className="prof-result-head">
            <ItemIcon id={selectedRecipe.sai} size={48} />
            <div>
              <h3>{pick(outputName(selectedRecipe))}</h3>
              <p>
                {(() => {
                  const profession = professionById.get(selectedRecipe.prof);
                  return (
                    <>
                      <span
                        className="prof-dot"
                        style={{ background: profession?.cor }}
                        aria-hidden="true"
                      />{' '}
                      {pick(profession?.nome)} ·{' '}
                      {L === 'en'
                        ? `Level ${selectedRecipe.nivel} · Yields ${selectedRecipe.n} per craft · ${fmt(crafts)} ${crafts === 1 ? 'craft' : 'crafts'} for ${fmt(qty)} ${qty === 1 ? 'item' : 'items'}`
                        : `Nível ${selectedRecipe.nivel} · Rende ${selectedRecipe.n} por fabricação · ${fmt(crafts)} ${crafts === 1 ? 'fabricação' : 'fabricações'} para ${fmt(qty)} ${qty === 1 ? 'item' : 'itens'}`}
                    </>
                  );
                })()}
              </p>
            </div>
          </div>
          <ul className="prof-flat-list">
            {flat.map((row) => {
              const material = MATERIALS[row.materialId] ?? externalById[row.materialId];
              const profession = professionById.get(row.prof);
              const isChance = row.chance === true || CHANCE_MATERIAL_IDS.has(row.materialId);
              const supplier = supplierStatus(row.materialId, myIds);
              const status = mineActive ? resolveStatus(row) : null;
              const subRecipe = row.kind === 'craft' ? recipeByOutput.get(row.materialId) : null;
              return (
                <li key={`${row.kind}:${row.materialId}`} className="prof-flat-row">
                  <ItemIcon id={row.materialId} size={40} />
                  <div className="prof-flat-main">
                    <p className="prof-flat-name">
                      <strong>{pick(material?.nome)}</strong>
                      {!isChance && <span className="prof-flat-qty">×{fmt(row.qty)}</span>}
                    </p>
                    {subRecipe && (
                      <p className="prof-flat-sub">
                        Receita: {pick(profession?.nome)} · Nível {subRecipe.nivel} · Rende{' '}
                        {subRecipe.n}
                      </p>
                    )}
                    <p className="prof-flat-badges">
                      {row.kind === 'collect' && (
                        <span className="prof-badge is-collect">
                          {L === 'en' ? 'Gather' : 'Coletar'} · {pick(profession?.nome)} ·{' '}
                          {L === 'en' ? 'Level' : 'Nível'} {row.nivel}
                        </span>
                      )}
                      {row.kind === 'craft' && (
                        <span className="prof-badge is-craft">Fabricar antes</span>
                      )}
                      {row.kind === 'external' && (
                        <span className="prof-badge is-external">Fora das profissões</span>
                      )}
                      {isChance && <span className="prof-badge is-chance">Chance</span>}
                      {row.kind !== 'external' && supplier.canBuy && (
                        <span className="prof-badge is-supplier">
                          <Store size={12} aria-hidden="true" /> Comprar no Fornecedor
                        </span>
                      )}
                      {row.kind !== 'external' &&
                        !supplier.canBuy &&
                        SUPPLIER_NEVER_IDS.has(row.materialId) && (
                          <span className="prof-badge is-never">Fornecedor não vende</span>
                        )}
                      {status === 'ready' && (
                        <span className="prof-badge is-ready">Você já faz</span>
                      )}
                      {status === 'level-up' && (
                        <span className="prof-badge is-levelup">
                          Falta subir para o nível {row.nivel}
                        </span>
                      )}
                      {status === 'not-yours' && (
                        <span className="prof-badge is-notyours">Não é da sua profissão</span>
                      )}
                      {status === 'free' && (
                        <span className="prof-badge is-free">Profissão livre</span>
                      )}
                    </p>
                    {isChance && (
                      <p className="prof-flat-note">
                        {row.materialId === 'rare_dna'
                          ? 'Com Geneticista ativo, capturar um Alfa garante 1 DNA raro. Outro Pokémon de nível 25 ou mais tem 6% de chance se seu Geneticista também estiver no nível 25 ou mais.'
                          : 'Nos nodos de Mineração a partir do nível 10, 45% de chance de Poeira de gema: se sair, 1 unidade e 35% de chance de uma segunda.'}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="prof-empty">Nenhum item selecionado. Busque um item fabricável acima.</p>
      )}

      <ColetaAreasSection />

      <h2 className="prof-h2">
        <Calculator size={19} /> Calculadora de XP
      </h2>
      <p className="prof-lead">
        Quantas fabricações faltam para subir de nível? Informe o XP já acumulado no nível atual. A
        conta simula cada fabricação com a penalidade vigente, conta fabricações e XP bruto ganho
        (não unidades de produto); o jogo limita cada lote a 99 e impede fabricar durante uma
        batalha.
      </p>
      <div className="prof-xp-controls">
        <label>
          Profissão
          <select
            aria-label="Profissão da calculadora de XP"
            value={xpProf}
            onChange={(event) => {
              setXpProf(event.target.value);
              const first = RECIPES.find((recipe) => recipe.prof === event.target.value);
              setXpRecipeId(first?.id ?? null);
            }}
          >
            {PROFESSIONS.filter((profession) =>
              RECIPES.some((recipe) => recipe.prof === profession.id),
            ).map((profession) => (
              <option key={profession.id} value={profession.id}>
                {pick(profession.nome)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Receita
          <select
            aria-label="Receita da calculadora de XP"
            value={xpRecipe?.id ?? ''}
            onChange={(event) => setXpRecipeId(event.target.value)}
          >
            {xpRecipes.map((recipe) => (
              <option key={recipe.id} value={recipe.id}>
                {pick(outputName(recipe))} · Nível {recipe.nivel}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nível atual
          <input
            type="number"
            min="1"
            max="49"
            aria-label="Nível atual na calculadora de XP"
            value={fromLevel}
            onChange={(event) => {
              setFromLevel(Math.min(49, Math.max(1, Number(event.target.value) || 1)));
              setXpResidual(0);
            }}
          />
        </label>
        <label>
          XP já ganho neste nível
          <input
            type="number"
            min="0"
            max={xpToNext(fromLevel) - 1}
            step="1"
            aria-label="XP já ganho neste nível"
            value={xpResidual}
            onChange={(e) => setXpResidual(Number(e.target.value))}
          />
        </label>
        <label>
          Nível alvo
          <input
            type="number"
            min="2"
            max="50"
            aria-label="Nível alvo na calculadora de XP"
            value={targetLevel}
            onChange={(event) =>
              setTargetLevel(Math.min(50, Math.max(2, Number(event.target.value) || 2)))
            }
          />
        </label>
      </div>
      {xpResult ? (
        <p className="prof-xp-result" role="status" translate="no">
          ≈ {fmt(xpResult.crafts)} {L === 'en' ? 'crafts' : 'fabricações'} · {fmt(xpResult.totalXp)}{' '}
          {L === 'en' ? 'XP gained before level cap' : 'XP ganho antes do limite de nível'}
          <br />
          <small>
            {L === 'en' ? 'Final level' : 'Nível final'}: {xpResult.finalLevel} ·{' '}
            {L === 'en' ? 'XP within final level' : 'XP dentro do nível final'}:{' '}
            {fmt(xpResult.finalXpInLevel)}
          </small>
        </p>
      ) : (
        <p className="prof-empty">
          {xpRecipe && fromLevel < xpRecipe.nivel
            ? 'Esta receita exige nível maior que o atual. Selecione outra receita ou informe um nível válido.'
            : 'Informe um XP dentro do nível atual e um nível alvo maior que o atual.'}
        </p>
      )}
      <p className="prof-note">
        As faixas de penalidade: receita até 9 níveis abaixo do seu rende o XP cheio (×1,0); de 10 a
        19 níveis abaixo, metade (×0,5); de 20 a 29, um quinto (×0,2); 30 ou mais abaixo, quase nada
        (×0,05). Por isso, subir de nível pede receitas cada vez mais novas.
      </p>

      <h2 className="prof-h2">A profissão também contribui para o treinador</h2>
      <p className="prof-text">
        10% do XP de profissão após penalidade vira XP de Treinador, acumulando frações, até 100 XP
        por dia jogado. Mesmo no nível 50 da profissão essa contribuição continua.
      </p>
      <p className="prof-text">
        Geneticista: DNA comum, 1 por captura e 2 a partir do nível 20; soltar Pokémon não-ovo dá 1.
        O XP bruto é 30 por captura e 10 por soltura.
      </p>
      <p className="prof-text">
        Pesca: após sucesso, Kelp garantido (1, mais 40% e nível × 1,2% de bônus independentes),
        Pearl com 2% + nível × 0,12%. Culinária: XP bruto 60 + 12 por tipo de ingrediente da
        receita.
      </p>
      <p className="prof-text">
        Ferramentas reforçadas dão 50% de chance de 1 material extra no nodo; as de prata dão 100%.
        Cada ferramenta dura 40 coletas, e um veio antigo pode consumir um uso sem dar o bônus de
        quantidade do nodo.
      </p>
      <p className="prof-text">
        Nodos: 1 material, mais 50% de chance de outro e +2% por nível excedente (máximo 50%) de uma
        terceira unidade. Os bônus da ferramenta e Poeira de gema são separados.
      </p>
      <p className="prof-text">
        Soro e cápsula alteram a natureza ou o IV efetivo, não o valor de nascença nem a herança.
        Cápsula exige Pokémon no nível 50 ou mais; incubadora reduz os passos restantes do ovo pela
        metade uma única vez.
      </p>

      <h2 className="prof-h2">
        <ClipboardList size={19} /> Encomendas diárias
      </h2>
      <p className="prof-text">
        A cada dia de jogo (72 minutos jogados), cada profissão exercida pode receber 1 encomenda
        estável, de tarefa até 20 níveis abaixo. Quantidade de 1 a 12; paga 1,5× o preço de venda
        (mínimo ₽20 por unidade antes do multiplicador) e rende 2× o XP base por unidade, sujeito à
        penalidade de nível. Para material de coleta a base é 60% do XP do material por unidade.
      </p>

      <h2 className="prof-h2">
        <Store size={19} /> O Fornecedor
      </h2>
      <p className="prof-text">
        O Fornecedor vende materiais das profissões que você não exerce, até grau 3 e nunca de
        Geneticista. O preço é 4× o preço de venda. O limite compartilhado é 20 unidades por dia de
        jogo, não 20 transações. Itens de grau maior e amostras de DNA não são vendidos.
      </p>

      <h2 className="prof-h2">
        <Users size={19} /> Duplas recomendadas
      </h2>
      <p className="prof-lead">
        As quatro duplas que o próprio jogo sugere para as duas vagas de profissão principal:
      </p>
      <div className="prof-duo-grid">
        {DUOS.map((duo) => (
          <article key={duo.ids.join('+')} className="prof-duo-card">
            <h3>
              {duo.ids
                .map((id, index) => pick(professionById.get(id)?.nome ?? duo.nomes[index]))
                .join(' + ')}
            </h3>
            <p>{pick(duo.beneficio)}</p>
          </article>
        ))}
      </div>

      <p className="prof-note">
        <Clock size={14} aria-hidden="true" /> Resumo da troca: primeira grátis; depois, ₽10.000.
        Toda saída inicia 6 horas jogadas de espera; o XP fica guardado.
      </p>
    </section>
  );
}
