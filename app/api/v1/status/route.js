import { NextResponse } from "next/server";
import database from "@/infra/database.js";
import { withErrorHandler } from "@/models/controller.js";

export const dynamic = "force-dynamic";

export const GET = withErrorHandler(async () => {
  const version = await database.query("SHOW server_version;");
  return NextResponse.json({
    updated_at: new Date().toISOString(),
    dependencies: { database: { version: version.rows[0].server_version } },
  });
});
