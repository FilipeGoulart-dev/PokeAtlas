import { getAtlasStorage } from '../atlasStorage.js';
import { useState } from 'react';
import { ArrowUpRight, Moon, VolumeX, Sparkles, RotateCcw } from 'lucide-react';
import Modal from './Modal.jsx';
import { trainerAvatarPath } from '../trainerProfile.js';
import { pokemon } from '../pokedex.js';
import { Search, Star } from 'lucide-react';

export default function SettingsModal({
  onClose,
  profile,
  dark,
  setDark,
  reduced,
  setReduced,
  caught,
  favorites,
  progress,
  onEditProfile,
  onReplayOnboarding,
  onReset,
}) {
  const [heroQuery, setHeroQuery] = useState('');
  const [heroIds, setHeroIds] = useState(() => {
    try {
      const ids = JSON.parse(getAtlasStorage().getItem('pokeatlas-hero-pokemon'));
      return Array.isArray(ids) && ids.length ? ids.slice(0, 6) : [6, 9, 3, 94, 149, 144];
    } catch {
      return [6, 9, 3, 94, 149, 144];
    }
  });

  function toggleHeroPokemon(id) {
    setHeroIds((current) => {
      let next;
      if (current.includes(id)) next = current.filter((item) => item !== id);
      else if (current.length < 6) next = [...current, id];
      else return current;
      getAtlasStorage().setItem('pokeatlas-hero-pokemon', JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('pokeatlas-hero-selection', { detail: next }));
      return next;
    });
  }

  return (
    <Modal onClose={onClose} label="Preferências" className="settings-modal">
      <div className="eyebrow">DO SEU JEITO</div>
      <h2>Preferências</h2>
      <p className="subtle">Suas escolhas e conquistas ficam salvas neste navegador.</p>
      <button className="settings-profile-button" onClick={onEditProfile}>
        <img src={trainerAvatarPath(profile.avatar)} alt="" />
        <span>
          <strong translate="no">{profile.name}</strong>
          <small>Personalizar nome e avatar</small>
        </span>
        <ArrowUpRight size={17} />
      </button>
      <label className="setting-row">
        <span>
          <Moon size={19} />
          <span>
            <strong>Tema escuro</strong>
            <small>Uma luz mais suave para explorar.</small>
          </span>
        </span>
        <input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} />
      </label>
      <label className="setting-row">
        <span>
          <VolumeX size={19} />
          <span>
            <strong>Usar sprites estáticos</strong>
            <small>Desativa os Pokémon animados nos cards.</small>
          </span>
        </span>
        <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} />
      </label>
      <section className="hero-pokemon-settings" aria-labelledby="hero-pokemon-settings-title">
        <div className="hero-pokemon-settings-heading">
          <span>
            <Star size={17} />
            <strong id="hero-pokemon-settings-title">Pokémon no topo</strong>
          </span>
          <small>{heroIds.length}/6 selecionados</small>
        </div>
        <p className="subtle">Escolha até 6 Pokémon para a rotação da Pokédex.</p>
        <label className="hero-pokemon-search">
          <Search size={15} />
          <input
            value={heroQuery}
            onChange={(event) => setHeroQuery(event.target.value)}
            placeholder="Buscar por nome ou número"
            aria-label="Buscar Pokémon para o topo"
          />
        </label>
        <div
          className="hero-pokemon-picker"
          role="group"
          aria-label="Selecionar Pokémon para o topo"
        >
          {pokemon
            .filter((entry) =>
              `${entry.name} ${entry.id}`
                .toLocaleLowerCase('pt-BR')
                .includes(heroQuery.toLocaleLowerCase('pt-BR')),
            )
            .slice(0, 80)
            .map((entry) => (
              <label key={entry.id} title={entry.name}>
                <input
                  type="checkbox"
                  checked={heroIds.includes(entry.id)}
                  disabled={!heroIds.includes(entry.id) && heroIds.length >= 6}
                  onChange={() => toggleHeroPokemon(entry.id)}
                />
                <span>
                  #{String(entry.id).padStart(3, '0')} {entry.name}
                </span>
              </label>
            ))}
          {!pokemon.some((entry) =>
            `${entry.name} ${entry.id}`
              .toLocaleLowerCase('pt-BR')
              .includes(heroQuery.toLocaleLowerCase('pt-BR')),
          ) && <small>Nenhum Pokémon encontrado.</small>}
        </div>
      </section>
      <div className="settings-stats">
        <span>
          <strong>{caught.length}</strong>capturas
        </span>
        <span>
          <strong>{favorites.length}</strong>favoritos
        </span>
        <span>
          <strong>{progress.length}</strong>etapas
        </span>
      </div>

      <button
        className="secondary-button"
        style={{ width: '100%', justifyContent: 'center', marginBottom: 10 }}
        onClick={onReplayOnboarding}
      >
        <Sparkles size={15} />
        Rever tela de boas-vindas
      </button>
      <button
        className="danger-button"
        onClick={() => {
          if (
            window.confirm(
              'Apagar capturas, favoritos e etapas concluídas deste navegador? Esta ação não pode ser desfeita.',
            )
          )
            onReset();
        }}
      >
        <RotateCcw size={16} />
        Reiniciar meu progresso
      </button>
    </Modal>
  );
}
