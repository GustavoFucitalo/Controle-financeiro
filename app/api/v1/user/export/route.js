import { requireUser } from "@/models/authentication.js";
import { withErrorHandler } from "@/models/controller.js";
import { toLocalISODate } from "@/models/dates.js";
import expense from "@/models/expense.js";
import { expensesToCsv } from "@/models/export.js";

/** Baixa os gastos em CSV, inclusive fixos e parcelados já excluídos. */
export const GET = withErrorHandler(async () => {
  const current = await requireUser();
  const csv = expensesToCsv(await expense.listForExport(current.id));
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="meus-gastos-${toLocalISODate()}.csv"`,
    },
  });
});
