import type { Connection, RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { getRecapLocations } from "./reconcile-outlet-cv";

export const INITIAL_PLACEMENT_REASON = "perbaikan data awal";
const BATCH = "initial-cv-20261130";
type Target = {companyId:number;brandId:number;locationId:number};

// Caller owns one transaction. Lock employee rows before parent outlet rows, as transferEmployeeAction does.
export async function repairEmployeePlacement(conn: Connection) {
  const [placeholderCompanies]=await conn.query<RowDataPacket[]>("SELECT c.id FROM companies c JOIN brands b ON b.id=c.brand_id WHERE b.code='UNASSIGNED'");
  const placeholderIds=new Set(placeholderCompanies.map(c=>c.id));
  const [employees] = await conn.query<RowDataPacket[]>("SELECT id,company_id,brand_id,location_id,position_id,is_active FROM employees ORDER BY id FOR UPDATE");
  // Supplementary ownership explicitly supplied by the user for locations outside the PDF.
  const [allLocations]=await conn.query<RowDataPacket[]>("SELECT id,name,brand_id,is_active FROM locations ORDER BY id FOR UPDATE");
  const supplemental: Record<string,{brand:string;company:string}> = {
    DAPURMERANTI:{brand:"MUTIARA",company:"CV Mutiara Anugerah Prima"},
    GUDANG:{brand:"MUTIARA",company:"CV Mutiara Anugerah Prima"},
    OFFICE:{brand:"MUTIARA",company:"CV Mutiara Anugerah Prima"},
    OPERASIONALMANAGEMENT:{brand:"MUTIARA",company:"CV Mutiara Anugerah Prima"},
    JOJODIPONEGOROSKW:{brand:"JOJO",company:"CV Jojo Natura Sentosa"},
  };
  let supplementalMastersCorrected=0;
  for (const l of allLocations) {
    const key=l.name.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const expected=supplemental[key]; if (!expected) continue;
    const [owners]=await conn.execute<RowDataPacket[]>("SELECT c.id,c.brand_id FROM companies c JOIN brands b ON b.id=c.brand_id WHERE c.name=? AND b.code=? FOR SHARE",[expected.company,expected.brand]);
    if (owners.length!==1) throw new Error("Initial correction owner missing or ambiguous");
    const owner=owners[0];
    const [previous]=await conn.execute<RowDataPacket[]>("SELECT company_id FROM outlet_companies WHERE location_id=? FOR UPDATE",[l.id]);
    if (l.brand_id!==owner.brand_id || previous[0]?.company_id!==owner.id) {
      await conn.execute("INSERT IGNORE INTO outlet_cv_reconciliation(source_version,location_id,location_name,old_brand_id,old_company_id,old_is_active,new_brand_id,new_company_id,new_is_active) VALUES (?,?,?,?,?,?,?,?,?)",[BATCH,l.id,l.name,l.brand_id,previous[0]?.company_id??null,l.is_active,owner.brand_id,owner.id,l.is_active]);
      await conn.execute("UPDATE locations SET brand_id=? WHERE id=?",[owner.brand_id,l.id]);
      await conn.execute("INSERT INTO outlet_companies(location_id,company_id) VALUES (?,?) ON DUPLICATE KEY UPDATE company_id=VALUES(company_id)",[l.id,owner.id]);
      supplementalMastersCorrected++;
    }
  }
  const recap = await getRecapLocations(conn);
  const groups = new Map<string,RowDataPacket[]>();
  for (const row of recap) {
    if (row.actual_company_id!==row.company_id || row.actual_brand_id!==row.brand_id)
      throw new Error("Employee repair requires reconciled outlet masters");
    const group=groups.get(row.outlet_key)??[]; group.push(row);groups.set(row.outlet_key,group);
  }
  if (groups.size!==35) throw new Error("Employee repair requires all 35 recap outlets");
  const [owned] = await conn.query<RowDataPacket[]>(
    `SELECT l.id,l.name,l.is_active,c.id company_id,c.brand_id,b.code FROM locations l
     JOIN outlet_companies oc ON oc.location_id=l.id JOIN companies c ON c.id=oc.company_id
     JOIN brands b ON b.id=c.brand_id
     WHERE b.code<>'UNASSIGNED' AND (l.brand_id IS NULL OR l.brand_id=c.brand_id) FOR SHARE`);
  const targets = new Map<number,Target>(owned.map(l=>[l.id,{companyId:l.company_id,brandId:l.brand_id,locationId:l.id}]));
  let duplicateGroups=0,duplicateAliases=0,deactivatedAliases=0;
  for (const group of groups.values()) {
    const canonical=group.find(l=>l.name.trim().toUpperCase()===l.canonical_name.toUpperCase())??group[0];
    if (group.length>1) duplicateGroups++;
    for (const l of group) {
      targets.set(l.id,{companyId:canonical.company_id,brandId:canonical.brand_id,locationId:canonical.id});
      if (l.id===canonical.id) continue;
      duplicateAliases++;
      const [existing]=await conn.execute<RowDataPacket[]>("SELECT canonical_location_id FROM outlet_aliases WHERE alias_location_id=? FOR UPDATE",[l.id]);
      if (existing[0] && existing[0].canonical_location_id!==canonical.id)
        throw new Error("Outlet alias points to another canonical outlet");
      await conn.execute("INSERT IGNORE INTO outlet_aliases(alias_location_id,canonical_location_id,source_version,old_is_active) VALUES (?,?,?,?)",[l.id,canonical.id,"recap-20261130",l.is_active]);
      if (l.is_active) deactivatedAliases++;
      await conn.execute("UPDATE locations SET is_active=0 WHERE id=?",[l.id]);
    }
  }
  let changedEmployees=0,missingCvFilled=0,wrongCvCorrected=0,brandCorrected=0,locationConsolidated=0,verificationsReset=0;
  const unresolved=new Map<number,number>();
  const plans: {id:number;target:Target}[]=[];
  for (const e of employees) {
    const target=targets.get(e.location_id);
    if (!target) {unresolved.set(e.location_id,(unresolved.get(e.location_id)??0)+1);continue;}
    if (e.company_id===target.companyId && e.brand_id===target.brandId && e.location_id===target.locationId) continue;
    plans.push({id:e.id,target});changedEmployees++;
    if (e.company_id===null || placeholderIds.has(e.company_id)) missingCvFilled++;else if(e.company_id!==target.companyId)wrongCvCorrected++;
    if (e.brand_id!==target.brandId)brandCorrected++;
    if (e.location_id!==target.locationId)locationConsolidated++;
  }
  // Keep network round trips bounded: one audit/update/snapshot set per 200 employees.
  // Employee locks ensure no other placement can be recorded for this batch while IDs are linked.
  for (let offset=0;offset<plans.length;offset+=200) {
    const chunk=plans.slice(offset,offset+200);
    const ids=chunk.map(p=>p.id), marks=ids.map(()=>"?").join(",");
    const planSql=chunk.map(()=>"SELECT CAST(? AS UNSIGNED) employee_id,CAST(? AS UNSIGNED) company_id,CAST(? AS UNSIGNED) brand_id,CAST(? AS UNSIGNED) location_id").join(" UNION ALL ");
    const planValues=chunk.flatMap(p=>[p.id,p.target.companyId,p.target.brandId,p.target.locationId]);
    await conn.execute(
      `INSERT INTO employee_initial_reconciliation(batch,employee_id,old_company_id,old_brand_id,old_location_id,new_company_id,new_brand_id,new_location_id,old_verification,reason)
       SELECT ?,e.id,e.company_id,e.brand_id,e.location_id,p.company_id,p.brand_id,p.location_id,
        (SELECT JSON_OBJECT('verified_by',v.verified_by,'verified_at',DATE_FORMAT(v.verified_at,'%Y-%m-%d %H:%i:%s'),'note',v.note) FROM employee_verifications v WHERE v.employee_id=e.id),?
       FROM employees e JOIN (${planSql}) p ON p.employee_id=e.id`,[BATCH,INITIAL_PLACEMENT_REASON,...planValues]);
    await conn.execute(
      `UPDATE employees e JOIN employee_initial_reconciliation a ON a.employee_id=e.id
       SET e.company_id=a.new_company_id,e.brand_id=a.new_brand_id,e.location_id=a.new_location_id
       WHERE a.batch=? AND e.id IN (${marks})`,[BATCH,...ids]);
    const [boundary]=await conn.query<RowDataPacket[]>("SELECT id last_id FROM employee_placements ORDER BY id DESC LIMIT 1 FOR UPDATE");
    const lastId=Number(boundary[0]?.last_id??0);
    await conn.execute(
      `INSERT INTO employee_placements(employee_id,effective_date,company_id,brand_id,position_id,location_id,company_name,brand_name,position_name,location_name,reason,created_by)
       SELECT e.id,DATE(CONVERT_TZ(UTC_TIMESTAMP(),'+00:00','+07:00')),e.company_id,e.brand_id,e.position_id,e.location_id,c.name,b.name,p.name,l.name,?,NULL
       FROM employees e JOIN companies c ON c.id=e.company_id JOIN brands b ON b.id=e.brand_id
       JOIN positions p ON p.id=e.position_id JOIN locations l ON l.id=e.location_id WHERE e.id IN (${marks})`,[INITIAL_PLACEMENT_REASON,...ids]);
    const [snapshots]=await conn.execute<RowDataPacket[]>(`SELECT employee_id,id FROM employee_placements WHERE id>? AND employee_id IN (${marks})`,[lastId,...ids]);
    if (snapshots.length!==chunk.length || new Set(snapshots.map(h=>h.employee_id)).size!==chunk.length)
      throw new Error("Initial placement snapshots are missing or duplicated");
    await conn.execute(
      `UPDATE employee_initial_reconciliation a JOIN employee_placements h ON h.employee_id=a.employee_id AND h.id>?
       SET a.placement_id=h.id WHERE a.batch=? AND a.employee_id IN (${marks})`,[lastId,BATCH,...ids]);
    const [verification]=await conn.execute<ResultSetHeader>(
      `DELETE FROM employee_verifications WHERE employee_id IN (${marks})`,ids);
    verificationsReset+=verification.affectedRows;
  }
  const [after]=await conn.query<RowDataPacket[]>("SELECT id,company_id,brand_id,location_id,position_id,is_active FROM employees ORDER BY id FOR UPDATE");
  if (after.length!==employees.length) throw new Error("Employee count changed during initial correction");
  let matchedEmployees=0;
  for (let i=0;i<after.length;i++) {
    const e=after[i],before=employees[i];
    if (e.id!==before.id || e.is_active!==before.is_active || e.position_id!==before.position_id)
      throw new Error("Initial correction changed an unrelated employee field");
    const t=targets.get(before.location_id);
    if (t) {matchedEmployees++;if(e.company_id!==t.companyId||e.brand_id!==t.brandId||e.location_id!==t.locationId)throw new Error("Employee CV does not match canonical outlet");}
  }
  const [names]=await conn.query<RowDataPacket[]>("SELECT id,name,is_active FROM locations");
  const [possibleDuplicates]=await conn.query<RowDataPacket[]>(
    `SELECT COUNT(*) groups_found FROM (SELECT UPPER(TRIM(full_name)),birth_date FROM employees
     WHERE birth_date IS NOT NULL GROUP BY UPPER(TRIM(full_name)),birth_date HAVING COUNT(*)>1) d`);
  const [duplicateHistory]=await conn.query<RowDataPacket[]>(
    `SELECT COUNT(*) groups_found FROM (SELECT employee_id,effective_date,company_id,brand_id,position_id,location_id,reason
     FROM employee_placements GROUP BY employee_id,effective_date,company_id,brand_id,position_id,location_id,reason HAVING COUNT(*)>1) d`);
  return {batch:BATCH,reason:INITIAL_PLACEMENT_REASON,totalEmployees:employees.length,matchedEmployees,changedEmployees,missingCvFilled,wrongCvCorrected,brandCorrected,locationConsolidated,verificationsReset,supplementalMastersCorrected,duplicateOutletGroups:duplicateGroups,duplicateAliases,deactivatedAliases,
    activeEmployeesAtInactiveLocations:after.filter(e=>e.is_active && names.find(l=>l.id===e.location_id)?.is_active===0).length,possibleEmployeeDuplicateGroups:Number(possibleDuplicates[0].groups_found),duplicatePlacementGroups:Number(duplicateHistory[0].groups_found),
    unresolvedLocations:[...unresolved].map(([id,count])=>({id,name:names.find(l=>l.id===id)?.name??"Unknown",employees:count})),conflicts:0};
}

export async function verifyInitialPlacementHistory(conn: Connection) {
  const [rows]=await conn.execute<RowDataPacket[]>(
    `SELECT COUNT(*) records,SUM(IF(h.id IS NULL OR h.employee_id<>a.employee_id
      OR NOT(h.company_id <=> a.new_company_id) OR h.brand_id<>a.new_brand_id OR h.location_id<>a.new_location_id
      OR CONVERT(h.reason USING utf8mb4) COLLATE utf8mb4_unicode_ci<>CONVERT(a.reason USING utf8mb4) COLLATE utf8mb4_unicode_ci,1,0)) conflicts
     FROM employee_initial_reconciliation a LEFT JOIN employee_placements h ON h.id=a.placement_id WHERE a.batch=?`,[BATCH]);
  const result={records:Number(rows[0]?.records??0),conflicts:Number(rows[0]?.conflicts??0)};
  if (result.conflicts) throw new Error("Initial placement history links require review");
  return result;
}
