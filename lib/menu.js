/**
 * Menu lateral recolhido, só com os ícones. A escolha fica no navegador e é
 * aplicada em <html data-menu="recolhido">; a aparência está no CSS.
 */
const KEY = "menu";
const COLLAPSED = "recolhido";
const EVENT = "menu:change";

/** Roda no <head>, antes de a página aparecer, para o menu não piscar aberto. */
export const MENU_SCRIPT = `try{if(localStorage.getItem("${KEY}")==="${COLLAPSED}")document.documentElement.dataset.menu="${COLLAPSED}"}catch{}`;

export const isMenuCollapsed = () =>
  document.documentElement.dataset.menu === COLLAPSED;

export function setMenuCollapsed(collapsed) {
  const { dataset } = document.documentElement;
  if (collapsed) dataset.menu = COLLAPSED;
  else delete dataset.menu;
  try {
    if (collapsed) localStorage.setItem(KEY, COLLAPSED);
    else localStorage.removeItem(KEY);
  } catch {
    // Sem armazenamento, a escolha vale até recarregar a página.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeToMenu(callback) {
  window.addEventListener(EVENT, callback);
  return () => window.removeEventListener(EVENT, callback);
}
