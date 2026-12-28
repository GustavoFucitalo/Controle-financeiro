"use client";

import { useSyncExternalStore } from "react";
import {
  getInstallPrompt,
  installApp,
  subscribeToInstall,
} from "@/lib/install.js";
import Icon from "./Icon.js";

/** Só aparece quando o navegador permite instalar. */
export default function InstallButton({ className }) {
  const available = useSyncExternalStore(
    subscribeToInstall,
    () => getInstallPrompt() !== null,
    () => false,
  );
  if (!available) return null;
  return (
    <button type="button" className={className} onClick={installApp}>
      <Icon name="down" />
      <span className="nav-label">Instalar app</span>
    </button>
  );
}
