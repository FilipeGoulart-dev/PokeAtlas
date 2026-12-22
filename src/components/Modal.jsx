import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Modal({ onClose, children, className = '', label }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    function key(e) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {
        const els = ref.current?.querySelectorAll('button,input,select,a[href],[tabindex="0"]');
        if (!els?.length) return;
        const first = els[0],
          last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener('keydown', key);
      // O botão que abriu o modal pode não aceitar foco ao fechar: a barra
      // lateral fecha ao abrir o "Sobre" e fica fora da tela/inert (o botão
      // continua no DOM, mas o navegador ignora o focus), ele pode ter saído
      // do DOM ou ser o próprio modal (quando o efeito roda de novo e captura
      // o diálogo já focado). Tenta restaurar e confere; se não pegou, o foco
      // vai para o botão do menu, sempre visível, em vez de se perder.
      const canRestore =
        prev && prev !== document.body && prev.isConnected && !ref.current?.contains(prev);
      if (canRestore) {
        prev.focus();
        if (document.activeElement === prev) return;
      }
      document.querySelector('.menu-toggle')?.focus();
    };
  }, [onClose]);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={`modal ${className}`}
      >
        <button className="modal-close icon-button" onClick={onClose} aria-label="Fechar janela">
          <X size={20} />
        </button>
        {children}
      </section>
    </div>
  );
}
