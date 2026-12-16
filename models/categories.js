/**
 * Categorias de gasto. `limit` é a fatia máxima da renda considerada saudável
 * (referências usuais de educação financeira) e `tips` são ideias de ajuste.
 *
 * Tom das dicas: realista e acolhedor. Nem todo mundo pode mudar de casa,
 * renegociar aluguel, ter carro ou cozinhar todo dia — por isso cada categoria
 * começa reconhecendo os limites e oferece opções de esforços diferentes.
 */
export const CATEGORIES = {
  moradia: {
    label: "Moradia",
    kind: "necessidade",
    limit: 30,
    tips: [
      "Moradia costuma ser o gasto mais difícil de mexer, e tudo bem se mudar ou renegociar o aluguel não for uma opção agora. Comece pelo que está ao seu alcance.",
      "Nas contas de luz, veja se você tem direito à Tarifa Social de Energia (quem está no CadÚnico pode ter desconto) e repare nos aparelhos que mais pesam, como chuveiro elétrico e geladeira antiga.",
      "Em internet e celular, ligar dizendo que quer cancelar costuma render uma oferta melhor, e um plano mais simples pode dar conta do seu uso.",
      "Se o contrato estiver perto de renovar e você tiver uma boa relação com quem aluga, pode valer perguntar sobre um reajuste menor. Se não der, sem culpa: o ajuste pode vir de outras categorias.",
    ],
  },
  alimentacao: {
    label: "Alimentação",
    kind: "necessidade",
    limit: 15,
    tips: [
      "Comer bem não é luxo, e a ideia aqui não é passar aperto, só gastar melhor com o que você já compra.",
      "Uma lista simples antes do mercado e as marcas próprias dos supermercados já reduzem bastante a conta. Feiras no fim do horário e atacarejos também ajudam, se ficarem no seu caminho.",
      "Se o delivery é frequente, não precisa virar marmita todo dia (nem sempre há tempo ou energia). Pedir um pouco menos, ou retirar no local para não pagar a taxa, já faz diferença.",
    ],
  },
  transporte: {
    label: "Transporte",
    kind: "necessidade",
    limit: 15,
    tips: [
      "Transporte depende muito de onde você mora e trabalha, e nem toda região tem ônibus bom, ciclovia ou carona disponível. Considere só o que é viável na sua realidade.",
      "Se você tem carteira assinada, confira se está recebendo o vale-transporte: é um direito, e o desconto no salário é limitado a 6%.",
      "Com carro, vale fazer cotação do seguro na renovação, manter pneus calibrados e usar apps que comparam o preço do combustível. Com aplicativos de corrida, juntar trajetos ou dividir com colegas pode reduzir o custo.",
    ],
  },
  saude: {
    label: "Saúde",
    kind: "necessidade",
    limit: 10,
    tips: [
      "Cuidar da saúde não é onde se deve economizar a qualquer custo: adiar tratamento costuma sair mais caro depois.",
      "Pergunte sempre pelo genérico e veja se seus remédios estão no programa Farmácia Popular, que oferece vários de graça ou com desconto.",
      "Se o plano de saúde pesa muito, compare opções com coparticipação ou planos por associação/sindicato. Clínicas-escola de faculdades e clínicas populares atendem bem por menos.",
    ],
  },
  educacao: {
    label: "Educação",
    kind: "necessidade",
    limit: 10,
    tips: [
      "Educação costuma ser um investimento em você e na sua renda futura, então o objetivo é pagar menos, não abrir mão.",
      "Muitas instituições dão desconto por pontualidade ou aceitam renegociar mensalidades. Vale perguntar, com bolsas e financiamentos estudantis em mente.",
      "Livros usados, bibliotecas e cursos gratuitos de boa qualidade podem complementar sem custo.",
    ],
  },
  dividas: {
    label: "Dívidas e empréstimos",
    kind: "necessidade",
    limit: 15,
    tips: [
      "Ter dívidas não é falha de caráter: imprevistos, desemprego e juros altos pegam muita gente. O importante é ir resolvendo, uma de cada vez.",
      "Priorize as de juros mais altos (cartão rotativo e cheque especial). Feirões e mutirões de renegociação de bancos, Procon e birôs de crédito costumam oferecer descontos grandes.",
      "Só aceite um acordo cuja parcela caiba de verdade no seu mês, sem faltar para o básico. Um acordo que quebra depois só piora a situação.",
    ],
  },
  lazer: {
    label: "Lazer",
    kind: "desejo",
    limit: 10,
    tips: [
      "Lazer faz parte de uma vida saudável, e cortar tudo costuma não durar. A ideia é equilibrar, não zerar.",
      "Definir um valor mensal para lazer ajuda a aproveitar sem culpa. Dá para intercalar com programas gratuitos (parques, eventos públicos) e aproveitar dias de desconto.",
    ],
  },
  assinaturas: {
    label: "Assinaturas e streaming",
    kind: "desejo",
    limit: 5,
    tips: [
      "Mantenha as assinaturas que você realmente usa e curte. As esquecidas são as primeiras candidatas a sair.",
      "Uma opção é revezar: assinar um streaming por vez e trocar quando terminar o que queria ver. Vale também conferir a fatura atrás de cobranças que você nem lembrava.",
    ],
  },
  compras: {
    label: "Compras e vestuário",
    kind: "desejo",
    limit: 10,
    tips: [
      "Repor algo que gastou ou precisa para o trabalho não é luxo. O foco é nas compras por impulso.",
      "Esperar uns dias antes de uma compra não planejada ajuda a separar vontade de necessidade. Evite parcelar compras pequenas: somadas, as parcelas apertam os próximos meses.",
    ],
  },
  cuidados: {
    label: "Cuidados pessoais",
    kind: "desejo",
    limit: 5,
    tips: [
      "Cuidar de si importa, inclusive para a autoestima. Se pesar no orçamento, espaçar um pouco os serviços ou buscar pacotes com desconto já ajuda.",
    ],
  },
  outros: {
    label: "Outros",
    kind: "desejo",
    limit: 10,
    tips: [
      "Quando muita coisa cai em 'Outros', fica difícil enxergar para onde o dinheiro vai. Detalhar esses gastos em categorias ajuda a encontrar ajustes que façam sentido para você.",
    ],
  },
};

export const CATEGORY_KEYS = Object.keys(CATEGORIES);

export const KINDS = {
  necessidade: "Necessidade",
  desejo: "Desejo / estilo de vida",
};

/**
 * Fixo: se repete todo mês. Parcelado: se repete por um número certo de meses.
 * Avulso: acontece uma vez, no dia informado.
 */
export const RECURRENCES = {
  mensal: "Fixo (todo mês)",
  parcelado: "Parcelado (5x, 12x...)",
  avulso: "Avulso (uma vez)",
};
