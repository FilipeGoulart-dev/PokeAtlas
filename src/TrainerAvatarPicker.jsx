import { Check } from 'lucide-react';
import { trainerAvatars, trainerAvatarCollection, trainerAvatarPath } from './trainerProfile.js';

// Grade única: retratos clássicos e do PUE juntos, com selo discreto de
// origem em cada um (também diferencia nomes repetidos, como os dois Brock).
export default function TrainerAvatarPicker({ avatarId, onChange }) {
  return (
    <fieldset className="trainer-avatar-fieldset">
      <legend>Escolha seu avatar</legend>
      <p className="subtle trainer-avatar-hint">
        Retratos clássicos e do PUE, todos juntos — o selo mostra a origem de cada um.
      </p>
      <div className="trainer-avatar-grid">
        {trainerAvatars.map((avatar) => (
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
                className="trainer-avatar-art"
                src={trainerAvatarPath(avatar)}
                alt=""
                loading="lazy"
              />
              <span>{avatar.name}</span>
              <span className="trainer-avatar-collection">{trainerAvatarCollection(avatar)}</span>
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
