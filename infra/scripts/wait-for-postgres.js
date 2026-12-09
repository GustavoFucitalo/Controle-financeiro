import { execFileSync } from "node:child_process";

const maxAttempts = 60;

for (let attempt = 1; attempt <= maxAttempts; attempt++) {
  try {
    execFileSync(
      "docker",
      ["exec", "controle-financeiro-db", "pg_isready", "--host", "localhost"],
      { stdio: "pipe" },
    );
    console.log("\n🟢 PostgreSQL pronto para conexões.");
    process.exit(0);
  } catch {
    process.stdout.write(attempt === 1 ? "🔴 Aguardando PostgreSQL" : ".");
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

console.error("\nPostgreSQL não respondeu a tempo.");
process.exit(1);
