"use server";
import {requirePeople} from "./session";
import {withTransaction} from "@/core/db";
import {redirect} from "next/navigation";
import {z} from "zod";
import type {RowDataPacket} from "mysql2/promise";
export async function requestLeave(form:FormData){const a=await requirePeople();const p=z.object({type:z.coerce.number().int().positive(),start:z.string().date(),end:z.string().date(),reason:z.string().trim().min(5).max(500)}).safeParse(Object.fromEntries(form));if(!p.success||p.data.end<p.data.start)redirect("/people/leave?error=1");const d=p.data;const ok=await withTransaction(async c=>{const [e]=await c.execute<RowDataPacket[]>("SELECT id FROM employees WHERE id=? AND is_active=1 FOR UPDATE",[a.employee_id]);if(!e.length)return false;const [t]=await c.execute<RowDataPacket[]>("SELECT id FROM leave_types WHERE id=? AND is_active=1",[d.type]);if(!t.length)return false;const [overlap]=await c.execute<RowDataPacket[]>("SELECT id FROM leave_requests WHERE employee_id=? AND status IN ('PENDING','APPROVED') AND start_date<=? AND end_date>=? LIMIT 1",[a.employee_id,d.end,d.start]);if(overlap.length)return false;await c.execute("INSERT INTO leave_requests(employee_id,leave_type_id,start_date,end_date,reason) VALUES(?,?,?,?,?)",[a.employee_id,d.type,d.start,d.end,d.reason]);return true;});redirect(ok?"/people/leave?ok=1":"/people/leave?error=1");}
