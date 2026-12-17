import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function JourneySection({ id, title, image, spoiler = false, children }) {
  const contentId = useId();
  const headingId = contentId + '-heading';
  const [revealed, setRevealed] = useState(false);
  return (
    <section
      className="journey-section"
      id={id}
      aria-labelledby={headingId}
      tabIndex={id ? -1 : undefined}
    >
      <header className="journey-section-heading">
        {image && (
          <div className="journey-section-art">
            <img src={import.meta.env.BASE_URL + image} alt="" loading="lazy" />
          </div>
        )}
        <h3 id={headingId}>{title}</h3>
        {spoiler && (
          <button
            type="button"
            className="secondary-button journey-reveal"
            aria-expanded={revealed}
            aria-controls={contentId}
            aria-label={(revealed ? 'Ocultar detalhes de ' : 'Revelar detalhes de ') + title}
            onClick={() => setRevealed(!revealed)}
          >
            {revealed ? (
              <EyeOff size={16} aria-hidden="true" />
            ) : (
              <Eye size={16} aria-hidden="true" />
            )}
            {revealed ? 'Ocultar detalhes' : 'Revelar detalhes'}
          </button>
        )}
      </header>
      <div id={contentId} className="journey-section-body" hidden={spoiler && !revealed}>
        {(!spoiler || revealed) && children}
      </div>
    </section>
  );
}
