import {requirePeopleEnabled} from "@/modules/people/admin-gate";
import {requirePermission} from "@/core/rbac/guard";
import {PERMISSIONS} from "@/core/rbac/permissions";
import {directBrandScope} from "@/core/rbac/scope";
import {queryRows} from "@/core/db";
import {publishAnnouncement} from "@/modules/people/operations-actions";
import type {RowDataPacket} from "mysql2/promise";
export const instant=false;
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){requirePeopleEnabled();const a=await requirePermission(PERMISSIONS.peopleManage),s=directBrandScope(a,"b.id"),q=await searchParams;const brands=await queryRows<RowDataPacket>(`SELECT b.id,b.name FROM brands b WHERE b.is_active=1 AND ${s.clause} ORDER BY b.name`,s.params);return <section className="space-y-4"><h1 className="text-2xl font-semibold">Publikasi pengumuman</h1>{q.ok&&<p role="status">Pengumuman diterbitkan.</p>}{q.error&&<p role="alert">Periksa isi dan cakupan brand.</p>}<form action={publishAnnouncement} className="grid gap-3 rounded-xl border bg-white p-4"><label>Brand<select name="brand" required className="block w-full rounded border p-2"><option value="">Pilih tujuan</option>{a.scopeAll&&<option value="0">Semua brand</option>}{brands.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label><label>Judul<input name="title" required minLength={3} maxLength={150} className="block w-full rounded border p-2"/></label><label>Isi<textarea name="body" required minLength={10} maxLength={2000} className="block w-full rounded border p-2"/></label><button className="rounded bg-red-700 p-3 text-white">Terbitkan</button></form></section>}
