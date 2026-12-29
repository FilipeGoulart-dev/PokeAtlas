import { getAtlasStorage, isAtlasPreview } from '../atlasStorage.js';
import React, { useEffect, useRef, useState } from 'react';
import { Download, RefreshCw, WifiOff, X } from 'lucide-react';
import {
  INSTALL_DISMISSED_KEY,
  PWA_OFFLINE_READY_EVENT,
  PWA_UPDATE_EVENT,
  isStandaloneDisplay,
  parseDismissedAt,
  shouldOfferInstall,
} from '../pwa.js';

// Avisos discretos do PWA, um de cada vez, no canto inferior:
// - convite para instalar (só quando o navegador oferece o prompt);
// - nova versão disponível (o service worker novo já assumiu; recarregar
//   aplica na hora, "Depois" vale para esta sessão e a próxima visita já
//   abre na versão nova — ninguém fica preso em cache velho);
// - pronto para usar offline (primeira instalação do cache, some sozinho).
export default function PwaPrompts() {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [dismissedAt, setDismissedAt] = useState(() => {
    try {
      return parseDismissedAt(getAtlasStorage().getItem(INSTALL_DISMISSED_KEY));
    } catch {
      return null;
    }
  });
  const [updateReady, setUpdateReady] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const offlineTimer = useRef(null);

  useEffect(() => {
    if (isAtlasPreview) return;
    const onBeforeInstall = (event) => {
      // Segura o prompt do navegador para oferecer no nosso botão, no
      // nosso tempo — sem o banner automático interrompendo a leitura.
      event.preventDefault();
      setInstallPrompt(event);
    };
    const onInstalled = () => setInstallPrompt(null);
    const onUpdate = () => setUpdateReady(true);
    const onOfflineReady = () => {
      setOfflineReady(true);
      clearTimeout(offlineTimer.current);
      offlineTimer.current = setTimeout(() => setOfflineReady(false), 7000);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener(PWA_UPDATE_EVENT, onUpdate);
    window.addEventListener(PWA_OFFLINE_READY_EVENT, onOfflineReady);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener(PWA_UPDATE_EVENT, onUpdate);
      window.removeEventListener(PWA_OFFLINE_READY_EVENT, onOfflineReady);
      clearTimeout(offlineTimer.current);
    };
  }, []);

  const standalone =
    typeof window !== 'undefined' &&
    isStandaloneDisplay(window.matchMedia?.bind(window), window.navigator?.standalone);
  const offerInstall = shouldOfferInstall({
    hasPrompt: Boolean(installPrompt),
    standalone,
    dismissedAt,
    now: Date.now(),
  });

  const dismissInstall = () => {
    const now = Date.now();
    setDismissedAt(now);
    try {
      getAtlasStorage().setItem(INSTALL_DISMISSED_KEY, String(now));
    } catch {
      // Sem localStorage o convite volta na próxima visita; nada quebra.
    }
  };

  const install = async () => {
    if (!installPrompt) return;
    const promptEvent = installPrompt;
    setInstallPrompt(null);
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      // Recusou no prompt do navegador: respeita o mesmo prazo de dispensa.
      if (choice?.outcome !== 'accepted') dismissInstall();
    } catch {
      dismissInstall();
    }
  };

  // Prioridade: atualização > instalação > pronto offline.
  if (updateReady) {
    return (
      <div className="pwa-prompt" role="status">
        <RefreshCw size={18} aria-hidden="true" />
        <p>
          <strong>Nova versão do PokéAtlas disponível.</strong>
          <span>Recarregue para usar as novidades agora.</span>
        </p>
        <button
          type="button"
          className="pwa-prompt-primary"
          onClick={() => window.location.reload()}
        >
          Recarregar
        </button>
        <button
          type="button"
          className="pwa-prompt-close"
          aria-label="Deixar a atualização para depois"
          onClick={() => setUpdateReady(false)}
        >
          <X size={15} />
        </button>
      </div>
    );
  }

  if (offerInstall) {
    return (
      <div className="pwa-prompt" role="status">
        <Download size={18} aria-hidden="true" />
        <p>
          <strong>Instalar o PokéAtlas</strong>
          <span>Abre como aplicativo e funciona offline depois da primeira visita.</span>
        </p>
        <button type="button" className="pwa-prompt-primary" onClick={install}>
          Instalar
        </button>
        <button
          type="button"
          className="pwa-prompt-close"
          aria-label="Agora não, dispensar o convite de instalação"
          onClick={dismissInstall}
        >
          <X size={15} />
        </button>
      </div>
    );
  }

  if (offlineReady) {
    return (
      <div className="pwa-prompt" role="status">
        <WifiOff size={18} aria-hidden="true" />
        <p>
          <strong>Pronto para usar offline.</strong>
          <span>A wiki e seus dados ficam salvos neste aparelho.</span>
        </p>
        <button
          type="button"
          className="pwa-prompt-close"
          aria-label="Fechar aviso de pronto offline"
          onClick={() => setOfflineReady(false)}
        >
          <X size={15} />
        </button>
      </div>
    );
  }

  return null;
}
