import type { Connection, RowDataPacket } from "mysql2/promise";

const SOURCE = "recap-20261130";
const RAW_KEY = "REPLACE(UPPER(REGEXP_REPLACE(l.name,'[^A-Za-z0-9]','')),'SALTBREAD','')";
// Exact legacy master names observed in production, corresponding to the same full recap outlet.
const KEY = `CASE ${RAW_KEY}
 WHEN 'ANAGREENLAKECITY' THEN 'ANAGREENLAKE'
 WHEN 'JOJONIAGASKW' THEN 'JOJONIAGASINGKAWANG'
 WHEN 'JOJOSUIPINYUH' THEN 'JOJOSUNGAIPINYUH'
 ELSE ${RAW_KEY} END`;
// Aiven's existing master tables and newly created tables may have different utf8mb4 collations.
const text = (column: string) => `CONVERT(${column} USING utf8mb4) COLLATE utf8mb4_unicode_ci`;
const OUTLET_KEY = text("r.outlet_key");
const LOCATION_KEY = text(KEY);
const MATCH = `JOIN outlet_cv_recap r ON r.source_version=? AND ${OUTLET_KEY}=${LOCATION_KEY}`;
const OWNER = `JOIN brands b ON ${text("b.code")}=${text("r.brand_code")} JOIN companies c ON ${text("c.name")}=${text("r.company_name")} AND c.brand_id=b.id`;

// Caller must hold the migration named lock (production) and own a transaction.
export async function reconcileOutletCv(conn: Connection) {
  const [owners] = await conn.execute<RowDataPacket[]>(
    `SELECT r.outlet_key,c.id FROM outlet_cv_recap r ${OWNER} WHERE r.source_version=? FOR SHARE`, [SOURCE]);
  if (owners.length !== 35) throw new Error("Outlet recap requires 35 resolved brand/CV owners");
  await conn.execute(
    `INSERT INTO locations(brand_id,name,is_active)
     SELECT b.id,r.outlet_name,IF(r.force_closed,0,1) FROM outlet_cv_recap r ${OWNER}
     WHERE r.source_version=? AND NOT EXISTS (SELECT 1 FROM locations l WHERE ${LOCATION_KEY}=${OUTLET_KEY})`, [SOURCE]);
  await conn.execute<RowDataPacket[]>(`SELECT l.id FROM locations l ${MATCH} FOR UPDATE`,[SOURCE]);
  await conn.execute<RowDataPacket[]>(`SELECT oc.location_id FROM outlet_companies oc JOIN locations l ON l.id=oc.location_id ${MATCH} FOR UPDATE`,[SOURCE]);
  const changed = `NOT(l.brand_id <=> b.id) OR NOT(oc.company_id <=> c.id) OR (r.force_closed=1 AND l.is_active<>0)`;
  const [before] = await conn.execute<RowDataPacket[]>(
    `SELECT COUNT(*) total FROM locations l ${MATCH} ${OWNER}
     LEFT JOIN outlet_companies oc ON oc.location_id=l.id WHERE ${changed}`, [SOURCE]);
  await conn.execute(
    `INSERT IGNORE INTO outlet_cv_reconciliation(source_version,location_id,location_name,old_brand_id,old_company_id,old_is_active,new_brand_id,new_company_id,new_is_active)
     SELECT r.source_version,l.id,l.name,l.brand_id,oc.company_id,l.is_active,b.id,c.id,IF(r.force_closed,0,l.is_active)
     FROM locations l ${MATCH} ${OWNER} LEFT JOIN outlet_companies oc ON oc.location_id=l.id WHERE ${changed}`, [SOURCE]);
  await conn.execute(`UPDATE locations l ${MATCH} ${OWNER} SET l.brand_id=b.id,l.is_active=IF(r.force_closed,0,l.is_active)`,[SOURCE]);
  await conn.execute(
    `INSERT INTO outlet_companies(location_id,company_id)
     SELECT l.id,c.id FROM locations l ${MATCH} ${OWNER}
     ON DUPLICATE KEY UPDATE company_id=VALUES(company_id)`,[SOURCE]);
  const [check] = await conn.execute<RowDataPacket[]>(
    `SELECT COUNT(DISTINCT r.outlet_key) covered,COUNT(*) matched_locations,
       SUM(IF(l.brand_id=b.id AND oc.company_id=c.id AND (r.force_closed=0 OR l.is_active=0),0,1)) conflicts
     FROM outlet_cv_recap r ${OWNER} LEFT JOIN locations l ON ${LOCATION_KEY}=${OUTLET_KEY}
     LEFT JOIN outlet_companies oc ON oc.location_id=l.id WHERE r.source_version=?`,[SOURCE]);
  if (Number(check[0]?.covered)!==35 || Number(check[0]?.conflicts)!==0)
    throw new Error("Outlet reconciliation verification failed");
  const [companies] = await conn.execute<RowDataPacket[]>(
    `SELECT company_name,COUNT(*) outlets FROM outlet_cv_recap WHERE source_version=? GROUP BY company_name ORDER BY company_name`,[SOURCE]);
  const [unmatched] = await conn.execute<RowDataPacket[]>(
    `SELECT l.id,l.name FROM locations l LEFT JOIN outlet_cv_recap r ON r.source_version=? AND ${OUTLET_KEY}=${LOCATION_KEY}
     WHERE r.outlet_key IS NULL ORDER BY l.name LIMIT 100`,[SOURCE]);
  return { source:SOURCE,coveredOutlets:Number(check[0].covered),matchedLocations:Number(check[0].matched_locations),changedLocations:Number(before[0].total),conflicts:0,unmatchedLocations:unmatched.map(l=>({id:l.id,name:l.name})),companies:companies.map(c=>({name:c.company_name,outlets:Number(c.outlets)})) };
}

export async function getRecapLocations(conn: Connection) {
  const [rows] = await conn.execute<RowDataPacket[]>(
    `SELECT l.id,l.name,l.is_active,l.brand_id actual_brand_id,oc.company_id actual_company_id,
       r.outlet_key,r.outlet_name canonical_name,r.force_closed,b.id brand_id,c.id company_id
     FROM locations l ${MATCH} ${OWNER}
     LEFT JOIN outlet_companies oc ON oc.location_id=l.id ORDER BY l.id FOR SHARE`,[SOURCE]);
  return rows;
}
