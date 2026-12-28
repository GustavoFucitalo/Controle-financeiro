"use client";

import { useEffect } from "react";
import { setInstallPrompt } from "@/lib/install.js";
import InstallButton from "./InstallButton.js";

/**
 * Registra o service worker (necessário para instalar o app no Windows 10/11
 * pelo Edge ou Chrome) e guarda o convite de instalação do navegador. O botão
 * daqui é o das páginas sem menu; nas outras, ele fica dentro do menu.
 */
export default function PwaSetup() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const onPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const onInstalled = () => setInstallPrompt(null);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  return <InstallButton className="btn install" />;
}
