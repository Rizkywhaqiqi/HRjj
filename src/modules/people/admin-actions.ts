"use server";
import { requirePermission } from "@/core/rbac/guard";
import { PERMISSIONS } from "@/core/rbac/permissions";
import { directBrandScope } from "@/core/rbac/scope";
import { requirePeopleEnabled } from "./admin-gate";
import { token,digest } from "./policy";
import { withTransaction } from "@/core/db";
import type { RowDataPacket } from "mysql2/promise";
import { redirect } from "next/navigation";
import { z } from "zod";
export async function issueActivation(_previous:{token:string;error:string},form:FormData):Promise<{token:string;error:string}> {
 requirePeopleEnabled();
 const actor=await requirePermission(PERMISSIONS.peopleManage);
 const id=Number(form.get("employeeId"));
 if(!Number.isSafeInteger(id)||id<=0)return {token:"",error:"Karyawan tidak valid."};
 const scope=directBrandScope(actor,"e.brand_id"), raw=token();
 const ok=await withTransaction(async conn=>{
  const [rows]=await conn.execute<RowDataPacket[]>(`SELECT e.id FROM employees e WHERE e.id=? AND e.is_active=1 AND ${scope.clause} FOR UPDATE`,[id,...scope.params]);
  if(!rows.length)return false;
  const [accounts]=await conn.execute<RowDataPacket[]>("SELECT password_hash FROM people_accounts WHERE employee_id=? FOR UPDATE",[id]);
  if(accounts[0]?.password_hash)return false;
  await conn.execute("INSERT INTO people_accounts(employee_id,activation_hash,activation_expires) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 24 HOUR)) ON DUPLICATE KEY UPDATE activation_hash=VALUES(activation_hash),activation_expires=VALUES(activation_expires)",[id,digest(raw)]);
  await conn.execute("INSERT INTO audit_logs(user_id,action,entity_type,entity_id) VALUES(?,'people.activation.issue','employee',?)",[actor.id,String(id)]);
  return true;
 });
 return ok?{token:raw,error:""}:{token:"",error:"Akun sudah aktif atau di luar akses."};
}
export async function decidePeople(form:FormData) {
 requirePeopleEnabled();
 const actor=await requirePermission(PERMISSIONS.peopleDecide);
 const parsed=z.object({id:z.coerce.number().int().positive(),decision:z.enum(["APPROVED","REJECTED"]),note:z.string().trim().min(5).max(500)}).safeParse(Object.fromEntries(form));
 if(!parsed.success)redirect("/people-admin?error=1");
 const d=parsed.data,scope=directBrandScope(actor,"e.brand_id");
 const ok=await withTransaction(async conn=>{
  const [rows]=await conn.execute<RowDataPacket[]>(`SELECT r.id FROM people_requests r JOIN employees e ON e.id=r.employee_id WHERE r.id=? AND r.status='PENDING' AND r.kind IN ('PROFILE','LETTER') AND e.is_active=1 AND ${scope.clause} FOR UPDATE`,[d.id,...scope.params]);
  if(!rows.length)return false;
  await conn.execute("UPDATE people_requests SET status=?,decision_note=?,decided_by=?,decided_at=UTC_TIMESTAMP() WHERE id=? AND status='PENDING'",[d.decision,d.note,actor.id,d.id]);
  await conn.execute("INSERT INTO audit_logs(user_id,action,entity_type,entity_id,details) VALUES(?,'people.request.decision','people_request',?,?)",[actor.id,String(d.id),JSON.stringify({decision:d.decision})]);
  return true;
 });
 redirect(ok?"/people-admin?ok=1":"/people-admin?error=1");
}
