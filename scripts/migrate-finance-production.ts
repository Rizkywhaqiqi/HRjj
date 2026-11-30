// Backward-compatible schema rollout, only after a successful production build.
// Preview builds must never write to the shared production database.
import { repairEmployeePlacement, verifyInitialPlacementHistory } from "../database/repair-employee-placement";
import { reconcileOutletCv } from "../database/reconcile-outlet-cv";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createConnection, type RowDataPacket } from "mysql2/promise";
import { getDbConnectionOptions } from "../src/core/db-config";
async function main() {
  if (
    process.env.VERCEL_ENV !== "production" ||
    process.env.VERCEL_GIT_COMMIT_REF !== "main"
  ) {
    console.info("[finance-schema] Skipped outside production main.");
    return;
  }
  const conn = await createConnection({
    ...getDbConnectionOptions(),
    multipleStatements: true,
  });

  try {
    const [locks] = await conn.execute<RowDataPacket[]>(
      "SELECT GET_LOCK(?,30) acquired",
      ["hrjj-finance-schema"],
    );
    if (Number(locks[0]?.acquired) !== 1)
      throw new Error("Schema migration lock unavailable");
    for (const version of ["0018_finance_foundation.sql", "0019_outlet_companies.sql", "0020_complete_outlet_catalog.sql", "0021_reconcile_outlet_cv.sql", "0022_reconcile_legacy_outlet_names.sql", "0023_employee_initial_placement.sql"]) {
    const [rows] = await conn.execute<RowDataPacket[]>(
      "SELECT checksum FROM schema_migrations WHERE version=?",
      [version],
    );
    const sql = await readFile(`database/migrations/${version}`, "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");
    if (rows.length) {
      if (rows[0].checksum !== checksum)
        throw new Error("Finance migration checksum mismatch");
      console.info("[finance-schema] Already applied.");
      continue;
    }
    // Do not run older pending migrations or seeds against an existing production DB.
    await conn.query(sql);
    let outletReport;
    if (version === "0021_reconcile_outlet_cv.sql" || version === "0022_reconcile_legacy_outlet_names.sql") {
      await conn.beginTransaction();
      try {
        outletReport = await reconcileOutletCv(conn);
      } catch (error) {
        const [brands] = await conn.query<RowDataPacket[]>("SELECT id,code,name FROM brands ORDER BY id");
        const [companies] = await conn.query<RowDataPacket[]>("SELECT id,brand_id,name FROM companies ORDER BY id");
        console.error("[outlet-cv-diagnostic] " + JSON.stringify({brands,companies,code:(error as {code?:string}).code,sqlState:(error as {sqlState?:string}).sqlState,reason:error instanceof Error && error.message.startsWith("Outlet") ? error.message : "Database query failed"}));
        throw error;
      }
    }
    let employeeReport;
    if (version === "0023_employee_initial_placement.sql") {
      await conn.beginTransaction();
      employeeReport = await repairEmployeePlacement(conn);
    }
    await conn.execute(
      "INSERT INTO schema_migrations(version,checksum) VALUES (?,?)",
      [version, checksum],
    );
    if (outletReport) {
      await conn.commit();
      console.info("[outlet-cv-reconciliation] " + JSON.stringify(outletReport));
    }
    if (employeeReport) {
      await conn.commit();
      console.info("[employee-initial-reconciliation] " + JSON.stringify(employeeReport));
    }
    console.info(`[finance-schema] Applied ${version}.`);
    }
    console.info("[employee-initial-history-check] " + JSON.stringify(await verifyInitialPlacementHistory(conn)));
  } finally {
    await conn.rollback().catch(() => {});
    await conn
      .execute("SELECT RELEASE_LOCK(?)", ["hrjj-finance-schema"])
      .catch(() => {});
    await conn.end();
  }
}
main().catch(() => {
  console.error(
    "[finance-schema] Migration failed; deployment stopped. Check database schema/connection.",
  );
  process.exitCode = 1;
});
