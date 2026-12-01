import {requirePeople} from "@/modules/people/session";
import {queryRows} from "@/core/db";
import type {RowDataPacket} from "mysql2/promise";
const money=(n:unknown)=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR"}).format(Number(n));
export default async function Page(){const a=await requirePeople();const rows=await queryRows<RowDataPacket>("SELECT id,period,gross,deductions,net FROM people_payslips WHERE employee_id=? AND published_at<=UTC_TIMESTAMP() AND revoked_at IS NULL ORDER BY period DESC LIMIT 36",[a.employee_id]);return <section className="space-y-3"><h1 className="text-2xl font-semibold">Slip gaji</h1>{!rows.length&&<p>Belum ada slip gaji resmi diterbitkan Finance.</p>}{rows.map(r=><article key={r.id} className="rounded-xl border bg-white p-4"><h2 className="font-semibold">{r.period}</h2><p>Bruto: {money(r.gross)}</p><p>Potongan: {money(r.deductions)}</p><p className="font-semibold">Netto: {money(r.net)}</p></article>)}</section>}
