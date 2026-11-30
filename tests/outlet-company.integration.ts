import { test } from "node:test";
import assert from "node:assert/strict";
import { createConnection, type RowDataPacket } from "mysql2/promise";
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
    assert.equal(Number(counts[0].total),34);
    const [positions]=await conn.query<RowDataPacket[]>("SELECT id FROM positions WHERE is_active=1 LIMIT 1");
    const d={fullName:"Outlet Integration",employeeCode:"OUTLET-TEST",nik:null,birthPlace:null,birthDate:null,addressCurrent:null,addressKtp:null,email:null,phone:null,companyId:null,brandId:rows[0].brand_id,positionId:positions[0].id,locationId:rows[0].location_id,joinDate:null,maritalStatus:null,childrenCount:null};
    await assert.rejects(()=>insertEmployeeRecord(conn,{...d,companyId:rows[0].company_id+100000},null),/CV tidak sesuai/);
    await assert.rejects(()=>insertEmployeeRecord(conn,{...d,brandId:rows[0].brand_id+100000},null),/CV tidak sesuai/);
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
