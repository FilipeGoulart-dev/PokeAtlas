// Lógica pura dos avisos do PWA (instalar, nova versão, pronto offline).
// Fica separada do componente para poder ser testada sem navegador.

// Eventos disparados pelo registro do service worker (src/main.jsx) e
// ouvidos pelo componente de avisos (src/components/PwaPrompts.jsx).
export const PWA_UPDATE_EVENT = 'pokeatlas:pwa-update';
export const PWA_OFFLINE_READY_EVENT = 'pokeatlas:pwa-offline-ready';

// Quando a pessoa dispensa o convite de instalação, ele só volta depois
// deste prazo — convite discreto, sem incomodar a cada visita.
export const INSTALL_DISMISSED_KEY = 'pokeatlas-install-dismissed-at';
export const INSTALL_REOFFER_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

export function parseDismissedAt(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

// Já está rodando como app instalado? (display standalone ou o sinal
// equivalente do Safari no iOS.)
export function isStandaloneDisplay(matchMedia, navigatorStandalone = false) {
  if (navigatorStandalone) return true;
  return Boolean(matchMedia?.('(display-mode: standalone)')?.matches);
}

// O convite de instalação só aparece quando o navegador ofereceu o prompt
// (beforeinstallprompt), fora do app instalado e fora do prazo de dispensa.
export function shouldOfferInstall({ hasPrompt, standalone, dismissedAt, now }) {
  if (!hasPrompt || standalone) return false;
  if (dismissedAt == null) return true;
  return now - dismissedAt >= INSTALL_REOFFER_AFTER_MS;
}
