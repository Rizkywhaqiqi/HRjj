import { requirePermission } from "@/core/rbac/guard";
import { PERMISSIONS } from "@/core/rbac/permissions";
import Link from "next/link";

export const instant = false;

export default async function PeopleReadinessPage() {
  await requirePermission(PERMISSIONS.featureFlagManage);
  const enabled = process.env.PEOPLE_ENABLED === "true";
  return (
    <section className="space-y-6">
      <header>
        <p className="text-sm font-medium text-slate-500">Administrasi HR / JOJO People</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">JOJO People</h1>
        <p className="mt-2 text-sm text-slate-600">Status persiapan layanan mandiri karyawan.</p>
      </header>
      <div className="space-y-4 rounded-2xl border bg-white p-6">
        <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{enabled ? "Fitur diaktifkan" : "Dalam persiapan"}</span>
        <h2 className="text-lg font-semibold">{enabled ? "Konfigurasi admin aktif" : "Portal belum diaktifkan"}</h2>
        <p className="text-sm leading-relaxed text-slate-600">Aktivasi akun, persetujuan, hak cuti, pengumuman dan slip gaji tersedia setelah persiapan database dan pengujian selesai.</p>
        <p className="text-sm text-slate-500">Halaman ini tidak membaca tabel ESS dan tidak memverifikasi kesiapan database secara otomatis.</p>
        <ul className="space-y-2 border-t pt-4 text-sm text-slate-700">
          <li>Verifikasi struktur dan migrasi database ESS</li>
          <li>Verifikasi hak akses akun database khusus</li>
          <li>Pengujian integrasi HRjj dan portal karyawan</li>
        </ul>
        <Link href="/dashboard" className="inline-flex rounded-xl border px-4 py-2 text-sm font-medium">Kembali ke dashboard</Link>
      </div>
    </section>
  );
}
