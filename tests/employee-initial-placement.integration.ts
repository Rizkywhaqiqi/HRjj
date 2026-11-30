import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createConnection,type RowDataPacket,type ResultSetHeader} from "mysql2/promise";
import {repairEmployeePlacement,INITIAL_PLACEMENT_REASON,verifyInitialPlacementHistory} from "../database/repair-employee-placement";
import {getDataQuality} from "../src/modules/reports/data-quality";
import type {SessionUser} from "../src/types/database";
import {recordPlacement} from "../src/modules/finance/placement";

test("initial correction fills employee CV, consolidates outlet aliases and records one exact reason without merging people or rewriting prior history",{skip:process.env.HR_RUN_DB_INTEGRATION!=="1"},async()=>{
 assert.equal(process.env.CI,"true");assert.equal(process.env.DB_HOST,"127.0.0.1");
 const conn=await createConnection({host:"127.0.0.1",port:Number(process.env.DB_PORT??3306),user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME});
 try {
  await conn.query("ALTER TABLE outlet_cv_recap CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci");
  await conn.beginTransaction();
  const code=randomUUID().slice(0,8);
  const [companies]=await conn.query<RowDataPacket[]>("SELECT id,name,brand_id FROM companies");
  const multi=companies.find(c=>c.name==='CV Multi Rasa Sentosa')!;
  const jly=companies.find(c=>c.name==='CV Rasa Manis Nusantara')!;
  const mutiara=companies.find(c=>c.name==='CV Mutiara Anugerah Prima')!;
  const [locs]=await conn.query<RowDataPacket[]>("SELECT id,name FROM locations");
  const canonical=locs.find(l=>l.name==='JOJO AYANI')!;
  const closed=locs.find(l=>l.name==='JLY MEGA MALL')!;
  const [positions]=await conn.query<RowDataPacket[]>("SELECT id FROM positions LIMIT 1");const position=positions[0].id;
  const [users]=await conn.query<RowDataPacket[]>("SELECT id FROM users LIMIT 1");const user=users[0].id;
  const [exitReasons]=await conn.query<RowDataPacket[]>("SELECT id FROM exit_reasons LIMIT 1");const exitReason=exitReasons[0].id;
  async function location(name:string,brand:number){const [r]=await conn.execute<ResultSetHeader>("INSERT INTO locations(name,brand_id) VALUES (?,?)",[name,brand]);return r.insertId;}
  const alias=await location('JOJO--AYANI',multi.brand_id);
  await conn.execute("INSERT INTO outlet_companies(location_id,company_id) VALUES (?,?)",[alias,multi.id]);
  const office=await location('Office',jly.brand_id);
  const unknown=await location('Unknown initial repair '+code,jly.brand_id);
  const ids:number[]=[];
  async function employee(loc:number,company:number|null,brand:number,active:number){const [r]=await conn.execute<ResultSetHeader>("INSERT INTO employees(employee_code,full_name,birth_date,company_id,brand_id,position_id,location_id,is_active,join_date,exit_date,exit_reason_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)",['REPAIR-'+code+'-'+ids.length,'Initial correction fixture','1990-01-01',company,brand,position,loc,active,'2026-01-01',active?null:'2026-02-01',active?null:exitReason]);ids.push(r.insertId);return r.insertId;}
  const missing=await employee(alias,null,jly.brand_id,1);
  const wrong=await employee(canonical.id,jly.id,jly.brand_id,0);
  const already=await employee(canonical.id,multi.id,multi.brand_id,1);
  const officeEmployee=await employee(office,null,jly.brand_id,1);
  const closedEmployee=await employee(closed.id,null,jly.brand_id,1);
  const unresolved=await employee(unknown,null,jly.brand_id,1);
  const baseline=await recordPlacement(conn,missing,null,'Baseline fixture original');
  await conn.execute("INSERT INTO employee_verifications(employee_id,verified_by,note) VALUES (?,?,?)",[missing,user,'Original verification']);
  await conn.execute("INSERT INTO salary_changes(employee_id,amount,effective_date,reason,requested_by,status) VALUES (?,?,?,?,?,'PENDING')",[missing,'1700000','2026-11-01','Fixture original salary',user]);
  const report=await repairEmployeePlacement(conn);
  assert.equal(report.changedEmployees,4);assert.equal(report.missingCvFilled,3);assert.equal(report.wrongCvCorrected,1);
  assert.equal(report.locationConsolidated,1);assert.ok(report.possibleEmployeeDuplicateGroups>=1);
  assert.equal(report.conflicts,0);assert.equal(report.unresolvedLocations.find(l=>l.id===unknown)?.employees,1);
  const [after]=await conn.execute<RowDataPacket[]>(`SELECT id,company_id,brand_id,location_id,is_active,position_id,DATE_FORMAT(join_date,'%Y-%m-%d') join_date FROM employees WHERE id IN (${ids.map(()=>'?').join(',')}) ORDER BY id`,ids);
  assert.equal(after.length,6);
  const m=after.find(e=>e.id===missing)!;assert.equal(m.company_id,multi.id);assert.equal(m.brand_id,multi.brand_id);assert.equal(m.location_id,canonical.id);
  assert.equal(after.find(e=>e.id===wrong)!.is_active,0);
  assert.equal(after.find(e=>e.id===already)!.company_id,multi.id);
  assert.equal(after.find(e=>e.id===officeEmployee)!.company_id,mutiara.id);
  assert.equal(after.find(e=>e.id===closedEmployee)!.is_active,1);
  assert.equal(after.find(e=>e.id===unresolved)!.company_id,null);
  for(const e of after){assert.equal(e.position_id,position);assert.equal(e.join_date,'2026-01-01');}
  const [oldHistory]=await conn.execute<RowDataPacket[]>("SELECT reason,company_id,location_id FROM employee_placements WHERE id=?",[baseline]);
  assert.equal(oldHistory[0].reason,'Baseline fixture original');assert.equal(oldHistory[0].company_id,null);assert.equal(oldHistory[0].location_id,alias);
  const [audit]=await conn.execute<RowDataPacket[]>("SELECT a.old_company_id,a.old_brand_id,a.old_location_id,a.old_verification,h.reason FROM employee_initial_reconciliation a JOIN employee_placements h ON h.id=a.placement_id WHERE a.employee_id=?",[missing]);
  assert.equal(audit[0].old_company_id,null);assert.equal(audit[0].old_brand_id,jly.brand_id);assert.equal(audit[0].old_location_id,alias);assert.ok(audit[0].old_verification);assert.equal(audit[0].reason,INITIAL_PLACEMENT_REASON);
  const [verification]=await conn.execute<RowDataPacket[]>("SELECT employee_id FROM employee_verifications WHERE employee_id=?",[missing]);assert.equal(verification.length,0);
  const [salary]=await conn.execute<RowDataPacket[]>("SELECT amount,status FROM salary_changes WHERE employee_id=?",[missing]);assert.equal(Number(salary[0].amount),1700000);assert.equal(salary[0].status,'PENDING');
  const [aliasState]=await conn.execute<RowDataPacket[]>("SELECT l.is_active,a.canonical_location_id FROM locations l JOIN outlet_aliases a ON a.alias_location_id=l.id WHERE l.id=?",[alias]);assert.equal(aliasState[0].is_active,0);assert.equal(aliasState[0].canonical_location_id,canonical.id);
  assert.equal((await verifyInitialPlacementHistory(conn)).conflicts,0);
  const actor:SessionUser={id:user,name:'Fixture',email:'fixture@example.test',roleId:1,roleName:'Fixture',scopeAll:true,sessionVersion:0,brandIds:[],permissions:[]};
  const quality=await getDataQuality(actor,conn);
  assert.equal(quality.duplicateRows.length,6);assert.equal(quality.inactiveAssignments.length,1);assert.equal(quality.initialHistoryConflicts,0);
  const scoped=await getDataQuality({...actor,scopeAll:false,brandIds:[mutiara.brand_id]},conn);
  assert.equal(scoped.duplicateRows.length,0);assert.equal(scoped.inactiveAssignments.length,0);assert.equal(scoped.initialCorrectionCount,1);
  const denied=await getDataQuality({...actor,scopeAll:false,brandIds:[]},conn);
  assert.equal(denied.duplicateRows.length,0);assert.equal(denied.inactiveAssignments.length,0);assert.equal(denied.initialCorrectionCount,0);
  const [beforeCount]=await conn.query<RowDataPacket[]>("SELECT COUNT(*) total FROM employee_placements");
  assert.equal((await repairEmployeePlacement(conn)).changedEmployees,0);
  const [afterCount]=await conn.query<RowDataPacket[]>("SELECT COUNT(*) total FROM employee_placements");assert.equal(afterCount[0].total,beforeCount[0].total);
 } finally {await conn.rollback();await conn.query("ALTER TABLE outlet_cv_recap CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");await conn.end();}
});
