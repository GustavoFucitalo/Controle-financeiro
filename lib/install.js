/**
 * Convite do navegador para instalar o app. Ele chega uma vez por carregamento
 * e fica guardado aqui, para o botão poder estar em mais de um lugar.
 */
let promptEvent = null;
const listeners = new Set();

export function setInstallPrompt(event) {
  promptEvent = event;
  for (const notify of listeners) notify();
}

export const getInstallPrompt = () => promptEvent;

export function subscribeToInstall(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export async function installApp() {
  await promptEvent?.prompt();
  setInstallPrompt(null);
}
