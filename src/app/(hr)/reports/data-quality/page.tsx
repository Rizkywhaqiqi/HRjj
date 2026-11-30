import Link from "next/link";
import {requirePermission,requireFeatureEnabled} from "@/core/rbac/guard";
import {PERMISSIONS} from "@/core/rbac/permissions";
import {getDataQuality} from "@/modules/reports/data-quality";
import {Card,CardBody,CardHeader,PageHeader,Alert,buttonSecondary} from "@/components/ui/primitives";
import {formatDate} from "@/components/shared/format";
export const instant=false;

export default async function DataQualityPage(){
 const actor=await requirePermission(PERMISSIONS.reportView);
 await requirePermission(PERMISSIONS.employeeView);
 await requirePermission(PERMISSIONS.employeeViewPrivateFields);
 await requireFeatureEnabled("reports");
 const data=await getDataQuality(actor);
 const groups=new Map<string,typeof data.duplicateRows>();
 for(const row of data.duplicateRows){const key=String(row.group_key)+"|"+row.birth_date;const group=groups.get(key)??[];group.push(row);groups.set(key,group);}
 return <div className="min-w-0 space-y-5 [&_h2]:break-words">
  <PageHeader title="Pemeriksaan data karyawan" description="Tinjau kemiripan identitas dan penempatan yang perlu dikonfirmasi, sesuai hak akses brand Anda." action={<Link href="/reports" className={buttonSecondary}>Kembali ke laporan</Link>}/>
  <div className="grid gap-3 sm:grid-cols-3">{[["Kelompok identitas mirip",groups.size],["Penempatan perlu diperiksa",data.inactiveAssignments.length],["Catatan koreksi awal",data.initialCorrectionCount]].map(([label,value])=><Card key={label}><CardBody><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></CardBody></Card>)}</div>
  {data.initialHistoryConflicts>0 ? <Alert tone="error">{data.initialHistoryConflicts} catatan koreksi perlu diperiksa kesesuaiannya dengan riwayat.</Alert> : <Alert tone="info">Catatan koreksi awal sesuai dengan riwayat penempatan.</Alert>}
  <section className="min-w-0 space-y-3" aria-label="Kemiripan identitas">
   <h2 className="text-lg font-semibold">Nama dan tanggal lahir yang sama</h2>
   <p className="text-sm text-slate-500">Kemiripan ini perlu diperiksa, belum membuktikan data orang yang sama. Cocokkan identitas pada detail karyawan sebelum menentukan koreksi. Maksimal 200 kandidat ditampilkan.</p>
   {groups.size ? [...groups].map(([key,rows])=><Card key={key}><CardHeader title={`${rows[0].full_name} · ${formatDate(rows[0].birth_date)}`} description={`${rows.length} record untuk diperiksa`}/><CardBody><div className="grid min-w-0 gap-3 sm:grid-cols-2">{rows.map(row=><div key={row.id} className="min-w-0 space-y-2 rounded-xl border border-slate-200 p-3 text-sm"><p className="break-words font-semibold">{row.employee_code} · {row.is_active ? "Aktif" : "Nonaktif"}</p><p className="break-words">{row.company_name??"CV belum diisi"} / {row.brand_name}</p><p className="break-words text-slate-500">{row.location_name}</p><Link href={`/employees/${row.id}`} className={`${buttonSecondary} min-h-11`}>Buka karyawan</Link></div>)}</div></CardBody></Card>):<p role="status" className="text-sm text-slate-500">Tidak ditemukan nama dan tanggal lahir yang sama dalam akses Anda.</p>}
  </section>
  <section className="min-w-0 space-y-3" aria-label="Penempatan pada outlet nonaktif">
   <h2 className="text-lg font-semibold">Karyawan aktif pada outlet nonaktif</h2>
   <p className="text-sm text-slate-500">Konfirmasi tempat kerja atau status karyawan. Penutupan outlet tidak otomatis mengakhiri hubungan kerja. Maksimal 100 record ditampilkan.</p>
   {data.inactiveAssignments.length ? <div className="grid min-w-0 gap-3 sm:grid-cols-2">{data.inactiveAssignments.map(row=><Card key={row.id}><CardBody><p className="break-words font-semibold">{row.full_name}</p><p className="mt-1 text-xs text-slate-500">{row.employee_code}</p><p className="mt-2 break-words text-sm">{row.location_name} · {row.company_name}</p><Link href={`/employees/${row.id}`} className={`${buttonSecondary} mt-3 min-h-11`}>Periksa penempatan</Link></CardBody></Card>)}</div>:<p role="status" className="text-sm text-slate-500">Tidak ada karyawan aktif pada outlet nonaktif dalam akses Anda.</p>}
  </section>
 </div>;
}
