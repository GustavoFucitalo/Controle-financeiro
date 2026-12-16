import Link from "next/link";

// Estática: o redirecionamento de quem já está logado é feito em proxy.js.
export default function Home() {
  return (
    <main className="landing">
      <div className="landing-inner">
        <span className="logo">💰 Controle Financeiro</span>
        <h1>Saiba para onde vai o seu dinheiro e comece a fazê-lo render.</h1>
        <p className="lead">
          Cadastre seu salário e quantos gastos quiser. Mostramos se o seu
          orçamento está saudável, onde dá para cortar e quais investimentos
          seguros cabem no seu bolso, com taxas atualizadas do Banco Central.
        </p>
        <div className="landing-actions">
          <Link className="btn primary big" href="/cadastro">
            Criar conta grátis
          </Link>
          <Link className="btn ghost big" href="/login">
            Já tenho conta
          </Link>
        </div>
        <ul className="features">
          <li>
            <strong>Gastos ilimitados</strong> organizados por categoria
          </li>
          <li>
            <strong>Diagnóstico 50/30/20</strong> da saúde do seu orçamento
          </li>
          <li>
            <strong>Dicas de corte</strong> personalizadas para os seus números
          </li>
          <li>
            <strong>Investimentos seguros</strong> com Selic, CDI e IPCA atuais
          </li>
        </ul>
        <p className="small">
          <Link href="/privacidade">Privacidade</Link>
        </p>
      </div>
    </main>
  );
}
