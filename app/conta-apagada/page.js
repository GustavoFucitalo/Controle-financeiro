import Link from "next/link";

export const metadata = { title: "Conta apagada" };

export default function ContaApagadaPage() {
  return (
    <main className="auth-page">
      <section className="card auth-card center">
        <h1>Conta apagada</h1>
        <p>Sua conta e todos os seus gastos foram apagados.</p>
        <Link className="btn ghost" href="/">
          Ir para o início
        </Link>
      </section>
    </main>
  );
}
