import UserMenu from "./UserMenu.js";

/** Topo das páginas de quem está logado. */
export default function Topbar({ user }) {
  return (
    <header className="topbar">
      <span className="logo">💰 Controle Financeiro</span>
      <UserMenu name={user.name.split(" ")[0]} />
    </header>
  );
}
