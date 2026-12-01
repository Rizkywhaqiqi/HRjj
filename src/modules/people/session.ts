import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import type { RowDataPacket } from "mysql2/promise";
import { queryRows } from "@/core/db";
import { digest, validToken, enabled } from "./policy";
export const COOKIE = "jojo_people_session";
export function requirePeopleEnabled() { if (!enabled()) notFound(); }
export const requirePeople = cache(async () => {
 requirePeopleEnabled();
 const raw = (await cookies()).get(COOKIE)?.value;
 if (!validToken(raw)) redirect("/people/login");
 const [row] = await queryRows<RowDataPacket & {employee_id:number;full_name:string;employee_code:string}>(`SELECT e.id employee_id,e.full_name,e.employee_code FROM people_sessions s JOIN people_accounts a ON a.employee_id=s.employee_id JOIN employees e ON e.id=a.employee_id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP() AND a.password_hash IS NOT NULL AND e.is_active=1`,[digest(raw)]);
 if (!row) redirect("/people/login");
 return row;
});
