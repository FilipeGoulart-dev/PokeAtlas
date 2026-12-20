import TrainerAvatarPicker from './TrainerAvatarPicker.jsx';
import { useId, useState } from 'react';
import { Save } from 'lucide-react';
import {
  trainerAvatarPath,
  cleanTrainerName,
  resolveTrainerProfile,
  TRAINER_NAME_LIMIT,
} from './trainerProfile.js';

export default function TrainerProfileEditor({ profile, saveName, onSave, onCancel }) {
  const [name, setName] = useState(profile.name);
  const [avatarId, setAvatarId] = useState(profile.avatar.id);
  const [error, setError] = useState('');
  const uid = useId();
  const preview = resolveTrainerProfile(name, avatarId);
  const cleanSaveName = cleanTrainerName(saveName);
  const usingSaveName = !!cleanSaveName && cleanTrainerName(name) === cleanSaveName;

  function save(event) {
    event.preventDefault();
    const cleanName = cleanTrainerName(name);
    if (!cleanName) {
      setError('Digite um nome para o seu treinador.');
      event.currentTarget.elements.trainerName.focus();
      return;
    }
    onSave(cleanName, preview.avatar.id);
  }

  return (
    <form className="trainer-editor" onSubmit={save} noValidate>
      <div className="eyebrow">A SUA JORNADA, DO SEU JEITO</div>
      <h2>Seu treinador</h2>
      <p className="subtle">Escolha como você aparece no PokéAtlas.</p>
      <div className="trainer-preview">
        <span className="trainer-preview-sprite">
          <img src={trainerAvatarPath(preview.avatar)} alt={`Avatar: ${preview.avatar.name}`} />
        </span>
        <span>
          <small>PRÉVIA DO PERFIL</small>
          <strong>Olá, {preview.name}!</strong>
          <span>A aventura é sua.</span>
        </span>
      </div>
      <label className="trainer-name-label" htmlFor={`${uid}-name`}>
        Nome do treinador{' '}
        <small>
          {name.length}/{TRAINER_NAME_LIMIT}
        </small>
      </label>
      <input
        className="trainer-name-input"
        id={`${uid}-name`}
        name="trainerName"
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setError('');
        }}
        maxLength={TRAINER_NAME_LIMIT}
        autoComplete="nickname"
        spellCheck={false}
        aria-invalid={!!error}
        aria-describedby={`${uid}-hint${error ? ` ${uid}-error` : ''}`}
        required
      />
      <p id={`${uid}-hint`} className="trainer-name-hint">
        Até {TRAINER_NAME_LIMIT} caracteres. Acentos são bem-vindos.
      </p>
      {cleanSaveName && (
        <div className="trainer-save-name">
          {usingSaveName ? (
            <p className="trainer-name-hint">
              Este é o nome do seu save importado — ele se atualiza sozinho se você importar outro
              save. Se editar o nome, o seu nome personalizado passa a ser mantido.
            </p>
          ) : (
            <>
              <p className="trainer-name-hint">
                Seu nome personalizado é mantido mesmo ao importar um save. Quer usar o nome do
                jogo?
              </p>
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setName(cleanSaveName);
                  setError('');
                }}
              >
                Usar nome do save ({cleanSaveName})
              </button>
            </>
          )}
        </div>
      )}
      {error && (
        <p id={`${uid}-error`} role="alert" className="trainer-name-error">
          {error}
        </p>
      )}
      <TrainerAvatarPicker avatarId={avatarId} onChange={setAvatarId} />
      <p className="trainer-storage-note">
        Nome e avatar ficam salvos apenas neste navegador. Nenhuma conta é criada.
      </p>
      <div className="trainer-editor-actions">
        {onCancel && (
          <button type="button" className="secondary-button" onClick={onCancel}>
            Cancelar
          </button>
        )}
        <button type="submit" className="primary-button">
          <Save size={15} /> Salvar perfil
        </button>
      </div>
    </form>
  );
}
