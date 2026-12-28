# Fucítalo Finance

App web de controle financeiro pessoal, instalável no Windows 10/11 como aplicativo (PWA).

- Cadastro e login de usuários (senha com hash bcrypt, sessão em cookie `httpOnly`)
- Renda mensal fixa e rendas temporárias (ex.: um auxílio por 4 meses)
- Projeção dos próximos 12 meses
- Metas, com quanto já foi juntado
- Gastos ilimitados, com categoria e tipo (**necessidade** ou **desejo**), editáveis
- Cálculo da sobra (renda − gastos)
- Diagnóstico de saúde financeira pela regra **50/30/20** e limites por categoria
- Sugestões de corte personalizadas, com quanto dá para economizar
- Sugestões de investimentos de baixo risco usando **Selic, CDI e IPCA atuais** (API pública do Banco Central), com simulação de 12 meses já descontando o IR

## Tecnologias

| Ferramenta           | Versão                       |
| -------------------- | ---------------------------- |
| Node.js              | 26 LTS                       |
| Next.js (App Router) | 16                           |
| React                | 19                           |
| PostgreSQL           | 19 (Docker)                  |
| ESLint / Prettier    | 9 (flat config) / 3          |
| node-pg-migrate + pg | migrations e acesso ao banco |

> O ESLint está na versão 9 porque é a mais recente suportada pelo `eslint-config-next`.

## Pré-requisitos (Windows)

1. [Node.js 26 LTS](https://nodejs.org/)
2. [Docker Desktop](https://www.docker.com/products/docker-desktop/) **aberto e rodando**
3. VS Code com as extensões **ESLint** e **Prettier** (recomendado)

## Como rodar em desenvolvimento

```bash
cp .env.example .env.development   # depois edite e defina sua senha local
npm install
npm run dev
```

O `npm run dev` sobe o PostgreSQL no Docker, espera ele ficar pronto, aplica as migrations e inicia o Next.js em http://localhost:3000.

Para desligar o banco: `npm run services:stop` (os dados ficam salvos no volume do Docker).

## Instalar como aplicativo no Windows 10/11

Com o app aberto no **Microsoft Edge** ou **Google Chrome**:

- clique no botão **⬇ Instalar app** (canto inferior direito), **ou**
- no Edge: menu `...` → **Aplicativos** → **Instalar este site como um aplicativo**;
  no Chrome: ícone de instalar na barra de endereço.

O app ganha ícone no Menu Iniciar/Barra de Tarefas e abre em janela própria.
Como o app precisa do servidor, ele deve estar rodando (localmente ou hospedado).

## Rodar tudo em Docker (modo produção)

```bash
docker compose --env-file .env.development --profile app up --build
```

## Scripts

| Script                                    | O que faz                                              |
| ----------------------------------------- | ------------------------------------------------------ |
| `npm run dev`                             | Banco + migrations + servidor de desenvolvimento       |
| `npm run build` / `npm start`             | Build e servidor de produção (aplica migrations antes) |
| `npm run migrations:create nome`          | Cria uma nova migration                                |
| `npm run migrations:up`                   | Aplica migrations pendentes                            |
| `npm run lint` / `npm run lint:fix`       | ESLint                                                 |
| `npm run format` / `npm run format:check` | Prettier                                               |
| `npm test`                                | Testes unitários (sem banco)                           |
| `npm run test:integration`                | Testes com PostgreSQL, em um banco separado            |

## Estrutura

```
app/                 páginas (/, /login, /cadastro, /painel) e API em app/api/v1
components/          componentes React do navegador (formulários, lista, PWA)
models/              regras de negócio (usuário, sessão, gastos, análise, investimentos)
infra/               conexão com o banco, migrations e scripts
public/              manifest, service worker e ícones do PWA
```

## API (v1)

| Método         | Rota                         | Descrição                                   |
| -------------- | ---------------------------- | ------------------------------------------- |
| GET            | `/api/v1/status`             | Saúde do serviço e versão do banco          |
| POST           | `/api/v1/users`              | Cadastro                                    |
| POST / DELETE  | `/api/v1/sessions`           | Login / logout                              |
| GET / PATCH    | `/api/v1/user`               | Dados do usuário / atualizar salário        |
| DELETE         | `/api/v1/user`               | Apagar a conta e os dados (pede a senha)    |
| PATCH          | `/api/v1/user/profile`       | Alterar nome e e-mail (e-mail pede a senha) |
| PATCH          | `/api/v1/user/password`      | Trocar a senha e encerrar as outras sessões |
| GET            | `/api/v1/user/export`        | Baixar os gastos em CSV                     |
| GET / POST     | `/api/v1/extra-incomes`      | Listar / criar renda temporária             |
| DELETE         | `/api/v1/extra-incomes/:id`  | Excluir renda temporária                    |
| GET / POST     | `/api/v1/expenses`           | Listar / criar gasto                        |
| PATCH / DELETE | `/api/v1/expenses/:id`       | Editar / excluir gasto                      |
| POST           | `/api/v1/statements/preview` | Ler a fatura do cartão (CSV), sem salvar    |
| POST           | `/api/v1/statements`         | Importar os itens escolhidos da fatura      |

Valores monetários são guardados em **centavos** (inteiros) para evitar erros de arredondamento.

## Segurança

- Arquivos `.env*` **não são versionados** (veja `.gitignore`); só o modelo `.env.example` vai para o Git.
- Nunca coloque senhas, tokens ou URLs de banco reais em código ou em arquivos versionados.
- Em produção, configure `DATABASE_URL` e as variáveis do Postgres direto no provedor de hospedagem.
- Senhas de usuários são guardadas com hash bcrypt; sessões usam cookie `httpOnly`, e o banco guarda só o hash do token.
- O login aceita 10 tentativas por e-mail e IP a cada 15 minutos; o cadastro, 10 por IP.
- A página `/privacidade` descreve o que é guardado: atualize-a ao guardar um dado novo.
- Em **Minha conta**, o usuário apaga a conta e todos os dados, confirmando com a senha.
- A fatura do cartão é lida e descartada: só os gastos confirmados são salvos. Arquivos `.csv`, `.ofx` e `.pdf` não são versionados.
- Os logs de erro não incluem mensagens nem detalhes com dados do usuário.

## Aviso

As sugestões de investimento são educativas e não são recomendação individual.
