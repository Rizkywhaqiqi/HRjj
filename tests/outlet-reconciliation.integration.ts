import {test} from "node:test";
import assert from "node:assert/strict";
import {createConnection,type RowDataPacket,type ResultSetHeader} from "mysql2/promise";
import {reconcileOutletCv} from "../database/reconcile-outlet-cv";

test("recap corrects existing wrong CV/brand, preserves prior mapping, is idempotent, and leaves unrelated outlets intact",{skip:process.env.HR_RUN_DB_INTEGRATION!=="1"},async()=>{
 assert.equal(process.env.CI,"true");assert.equal(process.env.DB_HOST,"127.0.0.1");
 const conn=await createConnection({host:"127.0.0.1",port:Number(process.env.DB_PORT??3306),user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME});
 try {
  // Reproduce Aiven's legacy/new-table collation mismatch, which a uniform fresh CI schema masks.
  await conn.query("ALTER TABLE outlet_cv_recap CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci");
  await conn.beginTransaction();
  const [owners]=await conn.query<RowDataPacket[]>("SELECT c.id,c.name,c.brand_id,b.code FROM companies c JOIN brands b ON b.id=c.brand_id");
  const right=owners.find(c=>c.name==='CV Multi Rasa Sentosa')!;
  const wrong=owners.find(c=>c.name==='CV Rasa Manis Nusantara')!;
  const [locations]=await conn.query<RowDataPacket[]>("SELECT id FROM locations WHERE name='JOJO AYANI'");
  const id=locations[0].id;
  await conn.execute("DELETE FROM outlet_cv_reconciliation WHERE source_version='recap-20261130' AND location_id=?",[id]);
  await conn.execute("UPDATE locations SET brand_id=? WHERE id=?",[wrong.brand_id,id]);
  await conn.execute("UPDATE outlet_companies SET company_id=? WHERE location_id=?",[wrong.id,id]);
  const [unrelated]=await conn.execute<ResultSetHeader>("INSERT INTO locations(brand_id,name) VALUES (?,?)",[wrong.brand_id,"Outlet tidak tercantum - rekonsiliasi"]);
  await conn.execute("INSERT INTO outlet_companies(location_id,company_id) VALUES (?,?)",[unrelated.insertId,wrong.id]);
  const [alias]=await conn.execute<ResultSetHeader>("INSERT INTO locations(brand_id,name) VALUES (?,?)",[wrong.brand_id,"Jojo--Ayani"]);
  const legacyIds: {id:number;company:string}[]=[];
  for(const [name,company] of [["Ana Greenlake City","CV Ana Bakery Indonesia"],["JOJO Niaga SKW","CV Jojo Natura Sentosa"],["JOJO Sui Pinyuh","CV Jojo Natura Sentosa"]]) {
    const [r]=await conn.execute<ResultSetHeader>("INSERT INTO locations(brand_id,name) VALUES (?,?)",[wrong.brand_id,name]);
    legacyIds.push({id:r.insertId,company});
  }
  const [before]=await conn.query<RowDataPacket[]>("SELECT COUNT(*) total FROM employees");
  const report=await reconcileOutletCv(conn);
  assert.equal(report.coveredOutlets,35);assert.equal(report.conflicts,0);assert.ok(report.changedLocations>=2);
  const [corrected]=await conn.execute<RowDataPacket[]>("SELECT l.brand_id,oc.company_id FROM locations l JOIN outlet_companies oc ON oc.location_id=l.id WHERE l.id IN (?,?)",[id,alias.insertId]);
  assert.equal(corrected.length,2);for(const row of corrected){assert.equal(row.brand_id,right.brand_id);assert.equal(row.company_id,right.id);}
  for(const legacy of legacyIds) {
    const [r]=await conn.execute<RowDataPacket[]>("SELECT c.name FROM outlet_companies oc JOIN companies c ON c.id=oc.company_id WHERE oc.location_id=?",[legacy.id]);
    assert.equal(r[0].name,legacy.company);
  }
  const [backup]=await conn.execute<RowDataPacket[]>("SELECT old_brand_id,old_company_id FROM outlet_cv_reconciliation WHERE source_version='recap-20261130' AND location_id=?",[id]);
  assert.equal(backup[0].old_company_id,wrong.id);assert.equal(backup[0].old_brand_id,wrong.brand_id);
  const [unchanged]=await conn.execute<RowDataPacket[]>("SELECT company_id FROM outlet_companies WHERE location_id=?",[unrelated.insertId]);assert.equal(unchanged[0].company_id,wrong.id);
  assert.equal((await reconcileOutletCv(conn)).changedLocations,0);
  const [after]=await conn.query<RowDataPacket[]>("SELECT COUNT(*) total FROM employees");assert.equal(after[0].total,before[0].total);
 } finally {await conn.rollback();await conn.query("ALTER TABLE outlet_cv_recap CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");await conn.end();}
});
