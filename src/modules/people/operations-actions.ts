"use server";
import {z} from "zod";
import {redirect} from "next/navigation";
import {requirePeopleEnabled} from "./admin-gate";
import {requirePermission} from "@/core/rbac/guard";
import {PERMISSIONS} from "@/core/rbac/permissions";
import {directBrandScope,canAccessBrand} from "@/core/rbac/scope";
import {withTransaction} from "@/core/db";
import type {RowDataPacket} from "mysql2/promise";
import {calendarDays,canCharge} from "./leave-policy";
export async function decideLeave(form:FormData){
 requirePeopleEnabled();const a=await requirePermission(PERMISSIONS.peopleDecide);
 const p=z.object({id:z.coerce.number().int().positive(),decision:z.enum(["APPROVED","REJECTED"]),days:z.coerce.number().min(0).max(366)}).safeParse(Object.fromEntries(form));if(!p.success)redirect("/people-admin/leave?error=1");
 const d=p.data,s=directBrandScope(a,"e.brand_id");
 const ok=await withTransaction(async c=>{
  const [rows]=await c.execute<RowDataPacket[]>(`SELECT r.id,r.employee_id,r.leave_type_id,DATE_FORMAT(r.start_date,'%Y-%m-%d') started,DATE_FORMAT(r.end_date,'%Y-%m-%d') ended FROM leave_requests r JOIN employees e ON e.id=r.employee_id WHERE r.id=? AND r.status='PENDING' AND e.is_active=1 AND ${s.clause} FOR UPDATE`,[d.id,...s.params]);
  const r=rows[0];if(!r)return false;
  if(d.decision==="APPROVED"){
   let max:number;try{max=calendarDays(r.started,r.ended);}catch{return false;}
   if(d.days>max)return false;
   const year=Number(r.started.slice(0,4));
   if(d.days>0){
    const [ent]=await c.execute<RowDataPacket[]>("SELECT entitled_days FROM people_leave_entitlements WHERE employee_id=? AND leave_type_id=? AND entitlement_year=? FOR UPDATE",[r.employee_id,r.leave_type_id,year]);
    if(!ent.length)return false;
    const [used]=await c.execute<RowDataPacket[]>("SELECT COALESCE(SUM(ch.charged_days),0) used FROM people_leave_charges ch JOIN leave_requests lr ON lr.id=ch.leave_request_id WHERE lr.employee_id=? AND lr.leave_type_id=? AND ch.entitlement_year=? AND lr.status='APPROVED'",[r.employee_id,r.leave_type_id,year]);
    if(!canCharge(Number(ent[0].entitled_days),Number(used[0].used),d.days,max))return false;
   }
   await c.execute("INSERT INTO people_leave_charges VALUES(?,?,?)",[d.id,year,d.days]);
  }
  await c.execute("UPDATE leave_requests SET status=?,decided_by=?,decided_at=UTC_TIMESTAMP() WHERE id=? AND status='PENDING'",[d.decision,a.id,d.id]);
  await c.execute("INSERT INTO audit_logs(user_id,action,entity_type,entity_id,details) VALUES(?,'people.leave.decision','leave_request',?,?)",[a.id,String(d.id),JSON.stringify({decision:d.decision,days:d.decision==="APPROVED"?d.days:0})]);return true;
 });redirect(ok?"/people-admin/leave?ok=1":"/people-admin/leave?error=1");
}
export async function publishAnnouncement(form:FormData){
 requirePeopleEnabled();const a=await requirePermission(PERMISSIONS.peopleManage);
 const p=z.object({brand:z.coerce.number().int().min(0),title:z.string().trim().min(3).max(150),body:z.string().trim().min(10).max(2000)}).safeParse(Object.fromEntries(form));if(!p.success)redirect("/people-admin/announcements?error=1");
 const d=p.data;if(d.brand===0?!a.scopeAll:!canAccessBrand(a,d.brand))redirect("/people-admin/announcements?error=1");
 await withTransaction(async c=>{await c.execute("INSERT INTO people_announcements(brand_id,title,body,published_by) VALUES(?,?,?,?)",[d.brand||null,d.title,d.body,a.id]);await c.execute("INSERT INTO audit_logs(user_id,action,entity_type) VALUES(?,'people.announcement.publish','announcement')",[a.id]);});redirect("/people-admin/announcements?ok=1");
}
