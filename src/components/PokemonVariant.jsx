import { pokedexSpriteScaleStyle } from '../pokedexSpriteScale.js';
import { useState } from 'react';
import lycanrocForms from '../data/pue-lycanroc-forms.json' with { type: 'json' };
import { advanceSprite } from '../pokemonSprites.js';
import {
  genderOptions,
  pokemonForms,
  variantCandidates,
  variantSprite,
} from '../pokemonVariants.js';

export default function PokemonVariant({ p, still, onFormChange }) {
  const options = genderOptions(p.id);
  const forms = pokemonForms(p.id);
  const [gender, setGender] = useState(options[0].value);
  const [shiny, setShiny] = useState(false);
  const [formId, setFormId] = useState('base');
  const [failedKey, setFailedKey] = useState('');
  const lycanroc = p.id === 745;
  const selectedForm = forms.find((form) => String(form.id) === formId);
  const actualGender = selectedForm?.gender || gender;
  const key = `${p.id}-${actualGender}-${shiny}-${still}-${formId}`;
  const source = variantSprite(p.id, shiny, actualGender, still, selectedForm?.id);
  const candidates = variantCandidates(p.id, shiny, actualGender, still, selectedForm?.id);
  return (
    <div className="pokemon-variant">
      {failedKey === key ? (
        <div className="variant-unavailable" role="status">
          Imagem desta versão indisponível.
        </div>
      ) : (
        <img
          key={key}
          className="detail-pokemon"
          style={pokedexSpriteScaleStyle(selectedForm?.id ?? p.id)}
          src={source}
          alt={`${p.name}${selectedForm ? ` · ${selectedForm.label}` : ''}${shiny ? ' Shiny' : ''} · ${options.find((o) => o.value === actualGender)?.label}`}
          onError={(event) => {
            if (!advanceSprite(event, candidates)) setFailedKey(key);
          }}
        />
      )}
      <div className="variant-controls">
        {forms.length > 0 && (
          <label>
            Forma
            <select
              aria-label="Forma do Pokémon"
              value={formId}
              onChange={(e) => {
                setFailedKey('');
                setFormId(e.target.value);
                onFormChange?.(e.target.value);
              }}
            >
              <option value="base">{lycanroc ? lycanrocForms.base.label : 'Forma original'}</option>
              {forms.map((form) => (
                <option key={form.id} value={form.id}>
                  {form.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Versão
          <select
            aria-label="Versão do Pokémon"
            value={shiny ? 'shiny' : 'normal'}
            onChange={(e) => {
              setFailedKey('');
              setShiny(e.target.value === 'shiny');
            }}
          >
            <option value="normal">Normal</option>
            <option value="shiny">Shiny ✨</option>
          </select>
        </label>
        <label>
          Gênero
          <select
            aria-label="Gênero do Pokémon"
            value={actualGender}
            onChange={(e) => {
              setFailedKey('');
              setGender(e.target.value);
            }}
            disabled={options.length === 1 || !!selectedForm?.gender}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <small>
        {lycanroc
          ? 'Arte de referência; formas e evolução confirmadas no PUE.'
          : selectedForm
          ? 'Visualização da forma; os dados abaixo pertencem à espécie original. Disponibilidade no jogo não confirmada.'
          : 'Imagem de referência; a disponibilidade no jogo pode variar.'}
      </small>
    </div>
  );
}
