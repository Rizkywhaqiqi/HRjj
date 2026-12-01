"use server";
import {requirePeopleEnabled} from "./admin-gate";
import {requirePermission} from "@/core/rbac/guard";
import {PERMISSIONS} from "@/core/rbac/permissions";
import {directBrandScope} from "@/core/rbac/scope";
import {withTransaction} from "@/core/db";
import type {RowDataPacket} from "mysql2/promise";
import {redirect} from "next/navigation";
import {entitlementSchema,publicationSchema} from "./finance-policy";
export async function setEntitlement(form:FormData){
 requirePeopleEnabled();const actor=await requirePermission(PERMISSIONS.peopleManage);const p=entitlementSchema.safeParse(Object.fromEntries(form));
 if(!p.success)redirect("/people-admin/entitlements?error=1");
 const d=p.data,s=directBrandScope(actor,"e.brand_id");
 const ok=await withTransaction(async c=>{
 const [e]=await c.execute<RowDataPacket[]>(`SELECT e.id FROM employees e WHERE e.id=? AND e.is_active=1 AND ${s.clause} FOR UPDATE`,[d.employeeId,...s.params]);if(!e.length)return false;
 const [t]=await c.execute<RowDataPacket[]>("SELECT id FROM leave_types WHERE id=? AND is_active=1",[d.type]);if(!t.length)return false;
 const [prior]=await c.execute<RowDataPacket[]>("SELECT entitled_days FROM people_leave_entitlements WHERE employee_id=? AND leave_type_id=? AND entitlement_year=? FOR UPDATE",[d.employeeId,d.type,d.year]);
 const [legacy]=await c.execute<RowDataPacket[]>("SELECT r.id FROM leave_requests r LEFT JOIN people_leave_charges ch ON ch.leave_request_id=r.id WHERE r.employee_id=? AND r.leave_type_id=? AND r.status='APPROVED' AND YEAR(r.start_date)<=? AND YEAR(r.end_date)>=? AND ch.leave_request_id IS NULL LIMIT 1",[d.employeeId,d.type,d.year,d.year]);if(legacy.length)return false;
 const [used]=await c.execute<RowDataPacket[]>("SELECT COALESCE(SUM(ch.charged_days),0) used FROM people_leave_charges ch JOIN leave_requests r ON r.id=ch.leave_request_id WHERE r.employee_id=? AND r.leave_type_id=? AND ch.entitlement_year=? AND r.status='APPROVED'",[d.employeeId,d.type,d.year]);if(Number(used[0].used)>d.days)return false;
 await c.execute("INSERT INTO people_leave_entitlements(employee_id,leave_type_id,entitlement_year,entitled_days) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE entitled_days=VALUES(entitled_days)",[d.employeeId,d.type,d.year,d.days]);
 await c.execute("INSERT INTO audit_logs(user_id,action,entity_type,entity_id,details) VALUES(?,'people.leave.entitlement','employee',?,?)",[actor.id,String(d.employeeId),JSON.stringify({type:d.type,year:d.year,previous:prior[0]?.entitled_days??null,days:d.days,note:d.note})]);return true;
 });redirect(ok?"/people-admin/entitlements?ok=1":"/people-admin/entitlements?error=1");
}
export async function publishPayslip(form:FormData){
 requirePeopleEnabled();const actor=await requirePermission(PERMISSIONS.financeApprove);await requirePermission(PERMISSIONS.financeView);
 const p=publicationSchema.safeParse(Object.fromEntries(form));if(!p.success||form.get("confirmed")!=="yes")redirect("/people-admin/payslips?error=1");
 const d=p.data,s=directBrandScope(actor,"e.brand_id");
 const ok=await withTransaction(async c=>{
 const [e]=await c.execute<RowDataPacket[]>(`SELECT e.id FROM employees e WHERE e.id=? AND ${s.clause} FOR UPDATE`,[d.employeeId,...s.params]);if(!e.length)return false;
 const [existing]=await c.execute<RowDataPacket[]>("SELECT id,revoked_at FROM people_payslips WHERE employee_id=? AND period=? FOR UPDATE",[d.employeeId,d.period]);if(existing.length&&!existing[0].revoked_at)return false;
 const gross=(d.gross/100).toFixed(2),deductions=(d.deductions/100).toFixed(2),net=(d.net/100).toFixed(2);
 await c.execute("INSERT INTO people_payslips(employee_id,period,gross,deductions,net,published_at) VALUES(?,?,?,?,?,UTC_TIMESTAMP()) ON DUPLICATE KEY UPDATE gross=VALUES(gross),deductions=VALUES(deductions),net=VALUES(net),published_at=UTC_TIMESTAMP(),revoked_at=NULL",[d.employeeId,d.period,gross,deductions,net]);
 await c.execute("INSERT INTO audit_logs(user_id,action,entity_type,entity_id,details) VALUES(?,'people.payslip.publish','employee',?,?)",[actor.id,String(d.employeeId),JSON.stringify({period:d.period})]);return true;
 });redirect(ok?"/people-admin/payslips?ok=1":"/people-admin/payslips?error=1");
}
export async function revokePayslip(form:FormData){
 requirePeopleEnabled();const actor=await requirePermission(PERMISSIONS.financeApprove);await requirePermission(PERMISSIONS.financeView);
 const id=Number(form.get("id"));if(!Number.isSafeInteger(id)||id<=0)redirect("/people-admin/payslips?error=1");const s=directBrandScope(actor,"e.brand_id");
 const ok=await withTransaction(async c=>{const [r]=await c.execute<RowDataPacket[]>(`SELECT p.id FROM people_payslips p JOIN employees e ON e.id=p.employee_id WHERE p.id=? AND p.revoked_at IS NULL AND ${s.clause} FOR UPDATE`,[id,...s.params]);if(!r.length)return false;await c.execute("UPDATE people_payslips SET revoked_at=UTC_TIMESTAMP() WHERE id=?",[id]);await c.execute("INSERT INTO audit_logs(user_id,action,entity_type,entity_id) VALUES(?,'people.payslip.revoke','people_payslip',?)",[actor.id,String(id)]);return true;});redirect(ok?"/people-admin/payslips?ok=1":"/people-admin/payslips?error=1");
}
