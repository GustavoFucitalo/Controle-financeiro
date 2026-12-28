import Link from "next/link";
import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell.js";
import ChangePassword from "@/components/ChangePassword.js";
import DeleteAccount from "@/components/DeleteAccount.js";
import EditProfile from "@/components/EditProfile.js";
import { getCurrentUser } from "@/models/authentication.js";
import { formatDateBR, toLocalISODate } from "@/models/dates.js";

export const metadata = { title: "Configurações" };

export default async function ContaPage() {
  const user = await getCurrentUser();
  // O parâmetro faz o proxy apagar o cookie inválido (ver app/painel/load.js).
  if (!user) redirect("/login?sessao=expirada");

  return (
    <AppShell
      title="Configurações"
      subtitle="Sua conta, sua senha e seus dados."
      className="account"
      userName={user.name}
    >
      <section className="card">
        <h2>Minha conta</h2>
        <p className="muted">
          Conta criada em {formatDateBR(toLocalISODate(user.created_at))}
        </p>
        <EditProfile name={user.name} email={user.email} />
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
          Um arquivo CSV com os seus gastos, inclusive os fixos e parcelados que
          você já excluiu. Ele abre no Excel e no Google Planilhas.
        </p>
        <a className="btn ghost" href="/api/v1/user/export" download>
          Baixar gastos (CSV)
        </a>
        <p className="small">
          <Link href="/privacidade">Como cuidamos dos seus dados</Link>
        </p>
      </section>

      <section className="card danger-zone">
        <h2>Apagar conta</h2>
        <p>
          Apaga sua conta, sua renda, suas metas e todos os gastos, inclusive os
          importados do cartão e os que já tinham sido excluídos.{" "}
          <strong>Não dá para desfazer.</strong> Se quiser uma cópia, baixe seus
          dados antes.
        </p>
        <DeleteAccount />
      </section>
    </AppShell>
  );
}
