import Link from "next/link";

export const metadata = { title: "Privacidade" };

// Mantenha igual ao que o app faz: ao guardar um dado novo, atualize aqui.
export default function PrivacidadePage() {
  return (
    <main className="dashboard privacy">
      <article className="card">
        <h1>Privacidade</h1>
        <p>
          Seus dados servem só para mostrar o seu controle financeiro a você.
          Não são vendidos nem usados em anúncios, e o app não tem ferramentas
          de rastreamento.
        </p>

        <h2>O que guardamos</h2>
        <ul>
          <li>Seu nome e e-mail.</li>
          <li>
            Sua senha, de forma embaralhada (hash): não dá para lê-la no banco.
          </li>
          <li>
            Sua renda, as rendas temporárias que você cadastrar e a divisão que
            você escolheu para elas.
          </li>
          <li>
            Seus gastos. Fixos e parcelados excluídos saem da lista, mas
            continuam guardados para a evolução mensal. Avulsos excluídos são
            apagados na hora.
          </li>
          <li>
            Suas metas: nome, tipo, valor e quanto você já juntou. As excluídas
            são apagadas na hora.
          </li>
          <li>
            Um cookie que mantém você conectado por até 30 dias. É o único que
            usamos.
          </li>
          <li>
            Preferências de tela, como o menu recolhido. Ficam só no seu
            navegador.
          </li>
          <li>
            Um código gerado a partir do seu e-mail e do endereço da sua rede
            (IP) ao entrar ou criar a conta. Serve para barrar quem tenta
            adivinhar senhas e deixa de valer em 15 minutos.
          </li>
        </ul>

        <h2>Fatura do cartão</h2>
        <p>
          O arquivo é enviado ao servidor, lido e descartado. Só os gastos que
          você confirma são salvos, com o nome que vem na fatura. Esse nome pode
          ser o de uma pessoa, como em uma transferência.
        </p>

        <h2>Quem consegue ver</h2>
        <p>
          Outros usuários não têm acesso aos seus dados. Quem administra o app e
          o banco de dados consegue, tecnicamente, ler a renda, as metas e os
          gastos guardados. As empresas que hospedam o site e o banco processam
          esses dados para o app funcionar e podem registrar acessos, como o seu
          IP.
        </p>

        <h2>Suas escolhas</h2>
        <p>
          Em <Link href="/conta">Configurações</Link> você pode:
        </p>
        <ul>
          <li>corrigir seu nome e e-mail;</li>
          <li>baixar os seus gastos em um arquivo;</li>
          <li>trocar a senha e desconectar os outros aparelhos;</li>
          <li>
            apagar a conta e todos os dados. Cópias de segurança da hospedagem
            podem levar mais algum tempo para expirar.
          </li>
        </ul>

        <Link className="btn ghost" href="/">
          Voltar
        </Link>
      </article>
    </main>
  );
}
