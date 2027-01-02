import { useMemo, useState } from 'react';
import { Clock, MapPin, Package, Search } from 'lucide-react';
import {
  COLETA_AREAS,
  COLETA_RECARGA_MINUTOS,
  COLETA_TEM_DADOS,
  COLETA_VERSAO,
} from '../data/coletaAreas.js';
import { PROFESSIONS, MATERIALS } from '../data/pueProfessionsData.js';
import { PUE_ITEM_ART } from '../data/pueItemArt.js';
import { PROFESSION_ITEM_ART } from '../data/professionItemArt.js';
import { PUE_ITEM_ART_CATALOGUE } from '../data/pueItemArtCatalogue.js';
import { getStoredLang } from '../i18n.js';

// Visão "Coleta por área" da Mesa de Profissões: grade navegável e clicável
// de áreas. Clicar numa área abre os materiais que PODEM aparecer nela, com
// ícone, profissão e nível de cada um. Os pontos são sorteados ao redor do
// jogador, então a página nunca promete que um material específico esteja
// na área naquele momento. Dados: src/data/coletaAreas.js (JSON gerado
// pelo back-end a partir da extração do jogo).

const TEXT = {
  pt: {
    titulo: 'Coleta por área',
    intro:
      'Toque em uma área para ver os materiais possíveis segundo o vínculo histórico das tabelas. Pontos são sorteados ao redor do jogador; em interiores vale a tabela que cobre a maior parte da sala. A recarga da vaga é compartilhada entre tabelas da mesma sala; não são vagas extras por tabela.',
    vagas: (n) => `${n} ${n === 1 ? 'vaga' : 'vagas'} por bioma (limite, não garantia)`,
    recarga: `Depois de colher, o ponto volta após ${COLETA_RECARGA_MINUTOS} minutos jogados.`,
    versao: (v) =>
      `Associação de áreas ${v}; pesos e materiais conferidos em 1.4.0c, salas exatas não revalidadas.`,
    buscarLabel: 'Buscar área ou material',
    buscarPlaceholder: 'Buscar área ou material…',
    todas: 'Todas',
    semColetaTitulo: 'Áreas sem coleta',
    semColetaNota:
      'As áreas abaixo estão marcadas sem coleta na associação histórica; não inferimos ausência para tabelas não mapeadas.',
    semColetaSelo: 'Sem coleta',
    omitidasNota:
      'Áreas sem pontos de coleta, como as cidades, não entram nesta lista. Só aparecem aqui as áreas onde a coleta acontece.',
    preparando:
      'A lista de áreas desta versão está sendo preparada a partir dos dados do jogo. Quando ela entrar, cada área vai mostrar o bioma, os pontos ativos ao mesmo tempo e os materiais possíveis, com a profissão e o nível de cada um.',
    materiaisPossiveis: 'Materiais que podem aparecer',
    nivel: (n) => `Nível ${n}`,
    nenhumResultado: 'Nenhuma área encontrada com esse filtro.',
    materiaisCount: (n) => `${n} ${n === 1 ? 'material' : 'materiais'}`,
  },
  en: {
    titulo: 'Gathering by area',
    intro:
      'Tap an area to see possible materials based on the historical table mapping. Points are drawn around the player; indoors the table covering the largest part of the room applies. Slots share cooldown across tables in the same room; these are not extra slots per table.',
    vagas: (n) => `${n} ${n === 1 ? 'slot' : 'slots'} per biome (limit, not guarantee)`,
    recarga: `After you gather, the point comes back after ${COLETA_RECARGA_MINUTOS} minutes of play.`,
    versao: (v) =>
      `Area mapping ${v}; weights and materials checked in 1.4.0c, exact rooms not revalidated.`,
    buscarLabel: 'Search area or material',
    buscarPlaceholder: 'Search area or material…',
    todas: 'All',
    semColetaTitulo: 'Areas with no gathering',
    semColetaNota:
      'The areas below are marked as having no gathering in the historical mapping; we do not infer absence for unmapped tables.',
    semColetaSelo: 'No gathering',
    omitidasNota:
      'Areas with no gathering points, such as towns and cities, are not part of this list. Only areas where gathering happens appear here.',
    preparando:
      'The area list for this version is being prepared from the game data. When it lands, each area will show its biome, how many points stay active at the same time and the possible materials, with the profession and level of each one.',
    materiaisPossiveis: 'Materials that can appear',
    nivel: (n) => `Level ${n}`,
    nenhumResultado: 'No area found with this filter.',
    materiaisCount: (n) => `${n} ${n === 1 ? 'material' : 'materials'}`,
  },
};

const normalize = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');

function MaterialIcon({ id, size = 40 }) {
  const src = PUE_ITEM_ART[id] ?? PUE_ITEM_ART_CATALOGUE[id] ?? PROFESSION_ITEM_ART[id];
  if (src) {
    return (
      <img className="prof-item-icon" src={src} alt="" loading="lazy" width={size} height={size} />
    );
  }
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

export default function ColetaAreasSection() {
  const [lang] = useState(() => getStoredLang());
  const L = lang === 'en' ? 'en' : 'pt';
  const t = TEXT[L];
  const pick = (nome) => nome?.[L] ?? nome?.pt ?? '';

  const professionById = useMemo(
    () => new Map(PROFESSIONS.map((profession) => [profession.id, profession])),
    [],
  );

  const comColeta = useMemo(() => COLETA_AREAS.filter((area) => !area.semColeta), []);
  const semColeta = useMemo(() => COLETA_AREAS.filter((area) => area.semColeta), []);
  const biomas = useMemo(() => {
    const seen = new Map();
    for (const area of comColeta) {
      const nome = pick(area.bioma);
      if (nome && !seen.has(nome)) seen.set(nome, nome);
    }
    return [...seen.values()];
  }, [comColeta, L]);

  const [biomaFilter, setBiomaFilter] = useState('');
  const [query, setQuery] = useState('');
  const [selectedAreaId, setSelectedAreaId] = useState(null);

  const visibleAreas = useMemo(() => {
    const needle = normalize(query);
    return comColeta.filter((area) => {
      if (biomaFilter && pick(area.bioma) !== biomaFilter) return false;
      if (!needle) return true;
      if (normalize(pick(area.nome)).includes(needle)) return true;
      return area.materiais.some((material) =>
        normalize(pick(material.nome ?? MATERIALS[material.item]?.nome)).includes(needle),
      );
    });
  }, [comColeta, biomaFilter, query, L]);

  const selectedArea =
    visibleAreas.find((area) => area.id === selectedAreaId) ?? visibleAreas[0] ?? null;

  return (
    <>
      <h2 className="prof-h2 prof-section-target" id="profissoes/coleta" tabIndex={-1}>
        <MapPin size={19} /> {t.titulo}
      </h2>
      <p className="prof-lead">{t.intro}</p>
      <p className="prof-note">
        <Clock size={14} aria-hidden="true" /> {t.recarga} {t.versao(COLETA_VERSAO)}
      </p>

      {!COLETA_TEM_DADOS ? (
        <p className="prof-empty">{t.preparando}</p>
      ) : (
        <>
          <div className="coleta-controls">
            <div className="prof-search">
              <label className="prof-field-label" htmlFor="coleta-search-input">
                {t.buscarLabel}
              </label>
              <div className="prof-search-box">
                <Search size={15} aria-hidden="true" />
                <input
                  id="coleta-search-input"
                  type="search"
                  aria-label={t.buscarLabel}
                  placeholder={t.buscarPlaceholder}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
            </div>
          </div>

          {biomas.length > 1 && (
            <div className="prof-browse-chips" role="group" aria-label="Biomas">
              <button
                type="button"
                className={`prof-chip${biomaFilter === '' ? ' is-active' : ''}`}
                aria-pressed={biomaFilter === ''}
                onClick={() => setBiomaFilter('')}
              >
                {t.todas}
              </button>
              {biomas.map((bioma) => (
                <button
                  key={bioma}
                  type="button"
                  className={`prof-chip${biomaFilter === bioma ? ' is-active' : ''}`}
                  aria-pressed={biomaFilter === bioma}
                  onClick={() => setBiomaFilter(bioma)}
                >
                  {bioma}
                </button>
              ))}
            </div>
          )}

          {visibleAreas.length === 0 ? (
            <p className="prof-empty">{t.nenhumResultado}</p>
          ) : (
            <div className="coleta-grid">
              {visibleAreas.map((area) => {
                const isSelected = selectedArea?.id === area.id;
                return (
                  <button
                    key={area.id}
                    type="button"
                    className={`coleta-card${isSelected ? ' is-selected' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedAreaId(area.id)}
                  >
                    <span className="coleta-card-name">{pick(area.nome)}</span>
                    {pick(area.bioma) && <small>{pick(area.bioma)}</small>}
                    {area.vagas != null && <small>{t.vagas(area.vagas)}</small>}
                    <small>{t.materiaisCount(area.materiais.length)}</small>
                  </button>
                );
              })}
            </div>
          )}

          {selectedArea && (
            <div className="prof-result coleta-detail">
              <div className="prof-result-head">
                <div>
                  <h3>{pick(selectedArea.nome)}</h3>
                  <p>
                    {[
                      pick(selectedArea.bioma),
                      selectedArea.vagas != null ? t.vagas(selectedArea.vagas) : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </div>
              <h4 className="coleta-detail-title">{t.materiaisPossiveis}</h4>
              <ul className="prof-flat-list">
                {selectedArea.materiais.map((material) => {
                  const profession = professionById.get(material.profissao);
                  const nome = material.nome ?? MATERIALS[material.item]?.nome;
                  return (
                    <li key={material.item} className="prof-flat-row">
                      <MaterialIcon id={material.item} size={40} />
                      <div className="prof-flat-main">
                        <p className="prof-flat-name">
                          <strong>{pick(nome)}</strong>
                        </p>
                        <p className="prof-flat-badges">
                          {profession && (
                            <span
                              className="prof-badge is-collect"
                              style={{ borderColor: profession.cor, color: profession.cor }}
                            >
                              {pick(profession.nome)}
                            </span>
                          )}
                          {material.nivel != null && (
                            <span className="prof-badge">{t.nivel(material.nivel)}</span>
                          )}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {semColeta.length > 0 ? (
            <>
              <h3 className="coleta-sub">{t.semColetaTitulo}</h3>
              <p className="prof-browse-note">{t.semColetaNota}</p>
              <div className="coleta-grid">
                {semColeta.map((area) => (
                  <div key={area.id} className="coleta-card is-off">
                    <span className="coleta-card-name">{pick(area.nome)}</span>
                    {pick(area.bioma) && <small>{pick(area.bioma)}</small>}
                    <span className="prof-badge is-never">{t.semColetaSelo}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="prof-note">{t.omitidasNota}</p>
          )}
        </>
      )}
    </>
  );
}
