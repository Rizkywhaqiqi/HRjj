import type { Connection, RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { getRecapLocations } from "./reconcile-outlet-cv";
import { recordPlacement } from "../src/modules/finance/placement";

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
  for (const e of employees) {
    const target=targets.get(e.location_id);
    if (!target) {unresolved.set(e.location_id,(unresolved.get(e.location_id)??0)+1);continue;}
    if (e.company_id===target.companyId && e.brand_id===target.brandId && e.location_id===target.locationId) continue;
    await conn.execute(
      `INSERT INTO employee_initial_reconciliation(batch,employee_id,old_company_id,old_brand_id,old_location_id,new_company_id,new_brand_id,new_location_id,old_verification,reason)
       SELECT ?,e.id,e.company_id,e.brand_id,e.location_id,?,?,?,
        (SELECT JSON_OBJECT('verified_by',v.verified_by,'verified_at',DATE_FORMAT(v.verified_at,'%Y-%m-%d %H:%i:%s'),'note',v.note) FROM employee_verifications v WHERE v.employee_id=e.id),?
       FROM employees e WHERE e.id=?`,[BATCH,target.companyId,target.brandId,target.locationId,INITIAL_PLACEMENT_REASON,e.id]);
    await conn.execute("UPDATE employees SET company_id=?,brand_id=?,location_id=? WHERE id=?",[target.companyId,target.brandId,target.locationId,e.id]);
    const placementId=await recordPlacement(conn,e.id,null,INITIAL_PLACEMENT_REASON);
    if (!placementId) throw new Error("Initial placement snapshot was not created");
    await conn.execute("UPDATE employee_initial_reconciliation SET placement_id=? WHERE batch=? AND employee_id=?",[placementId,BATCH,e.id]);
    const [verification]=await conn.execute<ResultSetHeader>("DELETE FROM employee_verifications WHERE employee_id=?",[e.id]);
    verificationsReset+=verification.affectedRows;
    changedEmployees++;
    if (e.company_id===null || placeholderIds.has(e.company_id)) missingCvFilled++;else if(e.company_id!==target.companyId)wrongCvCorrected++;
    if (e.brand_id!==target.brandId)brandCorrected++;
    if (e.location_id!==target.locationId)locationConsolidated++;
  }
  const [after]=await conn.query<RowDataPacket[]>("SELECT id,company_id,brand_id,location_id,position_id,is_active FROM employees ORDER BY id");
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
