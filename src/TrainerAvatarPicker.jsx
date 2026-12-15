import { useState } from 'react';
import { Check } from 'lucide-react';
import { trainerAvatars, trainerAvatarPath } from './trainerProfile.js';

export default function TrainerAvatarPicker({ avatarId, onChange }) {
  const [showPue, setShowPue] = useState(() =>
    trainerAvatars.some((avatar) => avatar.id === avatarId && avatar.portrait),
  );
  const avatars = trainerAvatars.filter((avatar) => Boolean(avatar.portrait) === showPue);

  return (
    <fieldset className="trainer-avatar-fieldset">
      <legend>Escolha seu avatar</legend>
      <div className="trainer-avatar-collections" role="group" aria-label="Estilos de avatar">
        <button
          type="button"
          className="secondary-button"
          aria-pressed={!showPue}
          onClick={() => setShowPue(false)}
        >
          Sprites clássicos
        </button>
        <button
          type="button"
          className="secondary-button"
          aria-pressed={showPue}
          onClick={() => setShowPue(true)}
        >
          Retratos do PUE
        </button>
      </div>
      <div className="trainer-avatar-grid">
        {avatars.map((avatar) => (
          <label
            key={avatar.id}
            className={`trainer-avatar-option ${avatarId === avatar.id ? 'selected' : ''}`}
          >
            <input
              type="radio"
              name="trainerAvatar"
              value={avatar.id}
              checked={avatarId === avatar.id}
              onChange={() => onChange(avatar.id)}
            />
            <span className="trainer-avatar-tile">
              <img
                className={avatar.portrait ? 'trainer-avatar-art' : undefined}
                src={trainerAvatarPath(avatar)}
                alt=""
                loading="lazy"
              />
              <span>{avatar.name}</span>
              {avatarId === avatar.id && (
                <Check size={13} className="trainer-avatar-check" aria-hidden="true" />
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
