import Alerts from "./Alerts.js";
import DayRefresh from "./DayRefresh.js";
import Icon from "./Icon.js";
import Logo from "./Logo.js";
import MonthPicker from "./MonthPicker.js";
import Sidebar from "./Sidebar.js";

/**
 * Estrutura das páginas de quem está logado: menu, topo e conteúdo. `panel`:
 * dados de `loadPanel`, para o sino e a escolha do mês.
 */
export default function AppShell({
  title,
  subtitle,
  panel,
  showMonth = true,
  className = "",
  children,
}) {
  return (
    <div className="shell">
      <Sidebar />
      {panel && <DayRefresh today={panel.today} />}
      <div className="shell-main">
        <div className="mobile-brand">
          <Logo />
        </div>
        <header className="page-head">
          <span className="avatar">
            <Icon name="user" size={28} />
          </span>
          <div className="page-title">
            <h1>{title}</h1>
            <p className="muted">{subtitle}</p>
          </div>
          {panel && (
            <div className="page-tools">
              <Alerts alerts={panel.alerts} />
              {showMonth && (
                <MonthPicker
                  month={panel.analysis.month}
                  months={panel.months}
                />
              )}
            </div>
          )}
        </header>
        <main className={`dashboard ${className}`}>{children}</main>
      </div>
    </div>
  );
}
