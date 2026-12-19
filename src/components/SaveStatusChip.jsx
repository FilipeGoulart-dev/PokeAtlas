import { Check, Eye } from 'lucide-react';

// Status vindo do resumo do save importado (Fase 1). Sem save, não renderiza.
export default function SaveStatusChip({ status }) {
  if (!status) return null;
  if (status === 'capturado')
    return (
      <span className="save-status is-caught">
        <Check size={12} /> capturado
      </span>
    );
  if (status === 'visto')
    return (
      <span className="save-status is-seen">
        <Eye size={12} /> visto
      </span>
    );
  return <span className="save-status is-missing">falta</span>;
}
