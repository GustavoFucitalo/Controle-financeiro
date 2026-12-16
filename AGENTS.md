<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Controle Financeiro

App web de controle financeiro pessoal, distribuído como PWA (instalável no Windows 10/11).

## Tecnologias

- Node.js 26 com ESM (`"type": "module"`)
- Next.js 16 (App Router) + React 19
- PostgreSQL via Docker (`compose.yaml`), acesso com `pg`
- Migrations com `node-pg-migrate`
- ESLint 9 (flat config) + Prettier 3

## Estrutura

- `app/` — páginas e rotas de API (REST versionada em `app/api/v1/`)
- `models/` — regras de negócio
- `components/` — componentes React
- `lib/` — utilitários do front
- `infra/` — conexão com o banco, migrations e scripts de infraestrutura
- `public/` — arquivos estáticos e do PWA (manifest, service worker, ícones)

## Comandos

- `npm run dev` — sobe o Postgres no Docker, espera ficar pronto, aplica as migrations e inicia o Next em http://localhost:3000
- `npm run build` — aplica as migrations e faz o build do Next
- `npm run services:stop` / `services:down` — para / remove os containers
- `npm run migrations:create <nome>` — cria uma nova migration em `infra/migrations`
- `npm run migrations:up` — aplica as migrations
- `npm run lint` / `lint:fix` — ESLint
- `npm run format` / `format:check` — Prettier
- `npm test` / `test:watch` — testes unitários (`*.test.js`), sem banco
- `npm run test:integration` — sobe o Postgres e roda os `*.integration.test.js` em um banco separado (`<nome>_test`, recriado a cada execução)

## Ambiente

- Copie `.env.example` para `.env.development` e defina a senha local do banco
- Requer Docker rodando para o banco em desenvolvimento
