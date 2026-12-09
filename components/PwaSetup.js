"use client";

import { useEffect, useState } from "react";

/**
 * Registra o service worker (necessário para instalar o app no Windows 10/11
 * pelo Edge ou Chrome) e mostra um botão "Instalar app" quando o navegador permite.
 */
export default function PwaSetup() {
  const [installEvent, setInstallEvent] = useState(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const onPrompt = (event) => {
      event.preventDefault();
      setInstallEvent(event);
    };
    const onInstalled = () => setInstallEvent(null);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!installEvent) return null;

  return (
    <button
      className="btn install"
      onClick={async () => {
        await installEvent.prompt();
        setInstallEvent(null);
      }}
    >
      ⬇ Instalar app
    </button>
  );
}
