import { readFile } from "node:fs/promises";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createConnection, type RowDataPacket } from "mysql2/promise";
import { OUTLET_CATALOG } from "../src/modules/master-data/outlet-catalog";
import { insertEmployeeRecord } from "../src/modules/employees/insert-employee";

test("mapped outlet derives CV and rejects forged CV or brand without rewriting history", {skip:process.env.HR_RUN_DB_INTEGRATION !== "1"}, async()=>{
  assert.equal(process.env.CI,"true");
  assert.equal(process.env.DB_HOST,"127.0.0.1");
  const conn=await createConnection({host:"127.0.0.1",port:Number(process.env.DB_PORT??3306),user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME});
  try {
    await conn.beginTransaction();
    const [rows]=await conn.query<RowDataPacket[]>(`SELECT l.id location_id,l.brand_id,oc.company_id FROM locations l JOIN outlet_companies oc ON oc.location_id=l.id WHERE l.name='JOJO AYANI'`);
    assert.equal(rows.length,1);
    const [counts]=await conn.query<RowDataPacket[]>("SELECT COUNT(*) total FROM outlet_companies");
    assert.equal(Number(counts[0].total),35);
    const [catalogRows] = await conn.query<RowDataPacket[]>("SELECT l.name outlet_name,c.name company_name,b.code FROM locations l JOIN outlet_companies oc ON oc.location_id=l.id JOIN companies c ON c.id=oc.company_id JOIN brands b ON b.id=c.brand_id");
    for (const expected of OUTLET_CATALOG) {
      const actual = catalogRows.find(row=>row.outlet_name.toUpperCase()===expected.name);
      assert.ok(actual,expected.name);
      assert.equal(actual.company_name.toLowerCase(),expected.companyName.toLowerCase());
      assert.equal(actual.code,expected.brandCode);
    }
    const [shared] = await conn.query<RowDataPacket[]>("SELECT b.code,c.name FROM locations l JOIN brands b ON b.id=l.brand_id JOIN outlet_companies oc ON oc.location_id=l.id JOIN companies c ON c.id=oc.company_id WHERE l.name='JOJO X JLY SUWIGNYO'");
    assert.equal(shared[0].code,"JLY");
    assert.equal(shared[0].name,"CV Rasa Manis Nusantara");
    const [ana] = await conn.query<RowDataPacket[]>("SELECT id FROM brands WHERE code='ANA'");
    const [alias] = await conn.execute<import("mysql2/promise").ResultSetHeader>("INSERT INTO locations(brand_id,name) VALUES (?,?)",[ana[0].id,"Ana Saltbread Juanda"]);
    const [wrongBrand] = await conn.execute<import("mysql2/promise").ResultSetHeader>("INSERT INTO locations(brand_id,name) VALUES (?,?)",[rows[0].brand_id,"ANA-SALTBREAD-JUANDA"]);
    await conn.execute("UPDATE locations SET is_active=1 WHERE name='JLY MEGA MALL'");
    const migration = await readFile("database/migrations/0020_complete_outlet_catalog.sql","utf8");
    for (const sql of migration.replace(/^--.*$/gm,"").split(";")) if (sql.trim()) await conn.query(sql);
    const [closed] = await conn.query<RowDataPacket[]>("SELECT is_active FROM locations WHERE name='JLY MEGA MALL'");
    assert.equal(Number(closed[0].is_active),0);
    const [mappedAlias] = await conn.execute<RowDataPacket[]>("SELECT c.name FROM outlet_companies oc JOIN companies c ON c.id=oc.company_id WHERE oc.location_id=?",[alias.insertId]);
    assert.equal(mappedAlias[0].name,"CV Ana Bakery Indonesia");
    const [unmappedAlias] = await conn.execute<RowDataPacket[]>("SELECT company_id FROM outlet_companies WHERE location_id=?",[wrongBrand.insertId]);
    assert.equal(unmappedAlias.length,0);
    const [positions]=await conn.query<RowDataPacket[]>("SELECT id FROM positions WHERE is_active=1 LIMIT 1");
    const d={fullName:"Outlet Integration",employeeCode:"OUTLET-TEST",nik:null,birthPlace:null,birthDate:null,addressCurrent:null,addressKtp:null,email:null,phone:null,companyId:null,brandId:rows[0].brand_id,positionId:positions[0].id,locationId:rows[0].location_id,joinDate:null,maritalStatus:null,childrenCount:null};
    await assert.rejects(()=>insertEmployeeRecord(conn,{...d,companyId:rows[0].company_id+100000},null),/CV tidak sesuai/);
    await assert.rejects(()=>insertEmployeeRecord(conn,{...d,brandId:rows[0].brand_id+100000},null),/CV tidak sesuai/);
    const [unmapped] = await conn.execute<import("mysql2/promise").ResultSetHeader>("INSERT INTO locations(brand_id,name) VALUES (?,?)",[d.brandId,"UNMAPPED OUTLET TEST"]);
    await assert.rejects(()=>insertEmployeeRecord(conn,{...d,locationId:unmapped.insertId},null),/CV outlet belum diatur/);
    const e=await insertEmployeeRecord(conn,d,null);
    const [employee]=await conn.execute<RowDataPacket[]>("SELECT company_id FROM employees WHERE id=?",[e.employeeId]);
    assert.equal(employee[0].company_id,rows[0].company_id);
    const [history]=await conn.execute<RowDataPacket[]>("SELECT company_id FROM employee_placements WHERE employee_id=?",[e.employeeId]);
    assert.equal(history[0].company_id,rows[0].company_id);
    await conn.execute("UPDATE outlet_companies SET company_id=(SELECT id FROM companies WHERE name='CV Jojo Natura Sentosa') WHERE location_id=?",[d.locationId]);
    const [unchanged]=await conn.execute<RowDataPacket[]>("SELECT company_id FROM employee_placements WHERE employee_id=?",[e.employeeId]);
    assert.equal(unchanged[0].company_id,rows[0].company_id);
  } finally {await conn.rollback();await conn.end();}
});
