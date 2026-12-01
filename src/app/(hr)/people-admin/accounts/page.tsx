import {requirePeopleEnabled} from "@/modules/people/admin-gate";
import {requirePermission} from "@/core/rbac/guard";
import {PERMISSIONS} from "@/core/rbac/permissions";
import {directBrandScope} from "@/core/rbac/scope";
import {queryRows} from "@/core/db";
import type {RowDataPacket} from "mysql2/promise";
import ActivationForm from "./activation-form";
export const instant=false;
export default async function Page(){requirePeopleEnabled();const actor=await requirePermission(PERMISSIONS.peopleManage),s=directBrandScope(actor,"e.brand_id");const rows=await queryRows<RowDataPacket>(`SELECT e.id,e.full_name,e.employee_code,(a.password_hash IS NOT NULL) activated FROM employees e LEFT JOIN people_accounts a ON a.employee_id=e.id WHERE e.is_active=1 AND ${s.clause} ORDER BY e.full_name,e.id LIMIT 100`,s.params);return <section className="space-y-4"><h1 className="text-2xl font-semibold">Aktivasi JOJO People</h1><p className="text-sm text-slate-600">100 karyawan pertama dalam scope Anda.</p>{rows.map(r=><article key={r.id} className="rounded-xl border bg-white p-4"><h2 className="font-medium">{r.full_name} · {r.employee_code}</h2>{r.activated?<p>Aktif</p>:<ActivationForm id={r.id}/>}</article>)}</section>}
