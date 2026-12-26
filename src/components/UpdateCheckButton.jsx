import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { checkForAppUpdate, dataVersionOf } from '../appUpdate.js';
import release from '../data/pue-release.json' with { type: 'json' };

// Botão "Buscar atualizações" do menu lateral, logo abaixo de "Sobre o
// projeto" — pedido do Filipe para o visitante atualizar o próprio site:
// confere se o servidor já serve um build mais novo do que o carregado
// nesta aba (lógica em src/appUpdate.js). Estados:
// - checking: verificação em andamento (ícone girando);
// - current: "Você está na versão mais recente" + versão dos dados;
// - update: o botão vira "Recarregar para atualizar";
// - error: mensagem amigável, sem quebrar nada.
export default function UpdateCheckButton() {
  const [state, setState] = useState('idle');
  const dataVersion = dataVersionOf(release);

  async function applyUpdate() {
    // Dá ao service worker a chance de assumir a versão nova antes do
    // reload; o reload usa uma URL com carimbo para não reaproveitar o
    // index guardado em cache.
    try {
      const registration = await navigator.serviceWorker?.getRegistration?.();
      await registration?.update?.();
    } catch {
      // Sem service worker (preview/dev), o reload carimbado basta.
    }
    const url = new URL(import.meta.env.BASE_URL, window.location.origin);
    url.searchParams.set('atualizado', String(Date.now()));
    url.hash = window.location.hash;
    window.location.replace(url.toString());
  }

  async function handleClick() {
    if (state === 'checking') return;
    if (state === 'update') {
      await applyUpdate();
      return;
    }
    setState('checking');
    // Antes de comparar, pede ao service worker que procure versão
    // nova: se houver, ele baixa o precache novo e o aviso de nova
    // versão (PwaPrompts) também aparece.
    try {
      const registration = await navigator.serviceWorker?.getRegistration?.();
      await registration?.update?.();
    } catch {
      // Sem service worker, a comparação por fetch segue sozinha.
    }
    const result = await checkForAppUpdate({
      fetchFn: (url, options) => window.fetch(url, options),
      doc: document,
      baseUrl: import.meta.env.BASE_URL,
    });
    setState(result.status);
  }

  return (
    <>
      <button
        type="button"
        className="update-check-button"
        onClick={handleClick}
        disabled={state === 'checking'}
        aria-busy={state === 'checking' || undefined}
      >
        <RefreshCw
          size={17}
          aria-hidden="true"
          className={state === 'checking' ? 'update-check-spinning' : undefined}
        />
        {state === 'update' ? 'Recarregar para atualizar' : 'Buscar atualizações'}
      </button>
      {state !== 'idle' && (
        <div className="update-check-status" role="status" aria-live="polite">
          {state === 'checking' && <span>Verificando…</span>}
          {state === 'current' && (
            <>
              <span>Você está na versão mais recente</span>
              {dataVersion && (
                <span className="update-check-version">Dados do jogo · PUE {dataVersion}</span>
              )}
            </>
          )}
          {state === 'update' && <span>Atualização disponível</span>}
          {state === 'error' && (
            <span>Não foi possível verificar agora. Tente de novo mais tarde.</span>
          )}
        </div>
      )}
    </>
  );
}
