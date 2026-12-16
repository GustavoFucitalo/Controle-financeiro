import { redirect } from "next/navigation";
import ChangePassword from "@/components/ChangePassword.js";
import DeleteAccount from "@/components/DeleteAccount.js";
import Topbar from "@/components/Topbar.js";
import { getCurrentUser } from "@/models/authentication.js";
import { formatDateBR, toLocalISODate } from "@/models/dates.js";

export const metadata = { title: "Minha conta" };

export default async function ContaPage() {
  const user = await getCurrentUser();
  // O parâmetro faz o proxy apagar o cookie inválido (ver app/painel/page.js).
  if (!user) redirect("/login?sessao=expirada");

  return (
    <div className="app">
      <Topbar user={user} />
      <main className="dashboard account">
        <section className="card">
          <h2>Minha conta</h2>
          <dl className="account-data">
            <dt>Nome</dt>
            <dd>{user.name}</dd>
            <dt>E-mail</dt>
            <dd>{user.email}</dd>
            <dt>Conta criada em</dt>
            <dd>{formatDateBR(toLocalISODate(user.created_at))}</dd>
          </dl>
        </section>

        <section className="card">
          <h2>Trocar senha</h2>
          <p className="muted">
            Os outros aparelhos onde você entrou serão desconectados.
          </p>
          <ChangePassword email={user.email} />
        </section>

        <section className="card">
          <h2>Baixar meus dados</h2>
          <p>
            Um arquivo CSV com os seus gastos, inclusive os fixos e parcelados
            que você já excluiu. Ele abre no Excel e no Google Planilhas.
          </p>
          <a className="btn ghost" href="/api/v1/user/export" download>
            Baixar gastos (CSV)
          </a>
        </section>

        <section className="card danger-zone">
          <h2>Apagar conta</h2>
          <p>
            Apaga sua conta, sua renda e todos os gastos, inclusive os
            importados do cartão e os que já tinham sido excluídos.{" "}
            <strong>Não dá para desfazer.</strong> Se quiser uma cópia, baixe
            seus dados antes.
          </p>
          <DeleteAccount />
        </section>
      </main>
    </div>
  );
}
