"use client";

import { useId, useState } from "react";
import { OUTLET_CATALOG, findOutletOwnership } from "@/modules/master-data/outlet-catalog";
import { SubmitButton } from "@/components/ui/form";
import { inputClass } from "@/components/ui/primitives";

type Outlet = { id: number; name: string; brand_id: number | null; company_id?: number | null; city: string | null; address: string | null };
export default function OutletForm({ action, brands, companies, outlet }: {
  action: (form: FormData) => void;
  brands: { id: number; name: string }[];
  companies: { id: number; name: string; brand_id: number; is_active: number }[];
  outlet?: Outlet;
}) {
  const catalogId = useId();
  const [name, setName] = useState(outlet?.name ?? "");
  const ownership = findOutletOwnership(name);
  const automaticCompany = ownership ? companies.find(c => c.is_active && c.name.trim().toLocaleLowerCase("id-ID") === ownership.companyName.toLocaleLowerCase("id-ID")) : null;
  const [brand, setBrand] = useState(String(outlet?.brand_id ?? ""));
  const [company, setCompany] = useState(String(outlet?.company_id ?? ""));
  return <form action={action} className="grid min-w-0 gap-3 sm:grid-cols-2">
    {outlet && <input type="hidden" name="id" value={outlet.id} />}
    <label className="grid min-w-0 gap-1 text-sm">Nama outlet
      <input aria-label="Nama outlet" name="name" required maxLength={150} value={name} onChange={e => { setName(e.target.value); setBrand(""); setCompany(""); }} list={catalogId} className={inputClass} placeholder="Contoh: JOJO AYANI" />
    </label>
    <datalist id={catalogId}>{OUTLET_CATALOG.map(o => <option key={o.name} value={o.name} />)}</datalist>
    {ownership ? <>
      <label className="grid min-w-0 gap-1 text-sm">Brand outlet
        <input name="brandId" type="hidden" value={automaticCompany?.brand_id ?? ""} />
        <input aria-label="Brand outlet otomatis" readOnly value={brands.find(b => b.id === automaticCompany?.brand_id)?.name ?? ownership.brandCode} className={inputClass} />
      </label>
      <label className="grid min-w-0 gap-1 text-sm sm:col-span-2">CV pemilik outlet
        <input name="companyId" type="hidden" value={automaticCompany?.id ?? ""} />
        <input aria-label="CV pemilik outlet otomatis" readOnly value={ownership.companyName} className={inputClass} />
      </label>
      <p role={automaticCompany ? "status" : "alert"} className="text-xs text-slate-500 sm:col-span-2">{automaticCompany ? "Brand dan CV otomatis mengikuti rekap outlet." : "CV pada rekap belum tersedia atau nonaktif. Lengkapi master Brand & CV terlebih dahulu."}</p>
    </> : <>
    <label className="grid min-w-0 gap-1 text-sm">Brand outlet
      <select aria-label="Brand outlet" name="brandId" required value={brand} onChange={e => { setBrand(e.target.value); setCompany(""); }} className={inputClass}>
        <option value="">Pilih brand</option>{brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select>
    </label>
    <label className="grid min-w-0 gap-1 text-sm sm:col-span-2">CV pemilik outlet
      <select aria-label="CV pemilik outlet" name="companyId" required disabled={!brand} value={company} onChange={e => setCompany(e.target.value)} className={inputClass}>
        <option value="">Pilih CV</option>{companies.filter(c => String(c.brand_id) === brand && (c.is_active || c.id === outlet?.company_id)).map(c => <option key={c.id} value={c.id}>{c.name}{!c.is_active ? " (nonaktif)" : ""}</option>)}
      </select>
    </label>
      <p className="text-xs text-slate-500 sm:col-span-2">{name.trim() ? "Outlet ini belum tercantum di rekap. Atur brand dan CV sekali untuk outlet baru." : "Pilih nama outlet dari saran untuk mengisi brand dan CV otomatis."}</p>
    </>}
    <label className="grid min-w-0 gap-1 text-sm">Kota (opsional)
      <input name="city" maxLength={100} defaultValue={outlet?.city ?? ""} className={inputClass} />
    </label>
    <label className="grid min-w-0 gap-1 text-sm">Alamat (opsional)
      <input name="address" maxLength={1000} defaultValue={outlet?.address ?? ""} className={inputClass} />
    </label>
    <p className="text-xs text-slate-500 sm:col-span-2">CV diatur sekali di sini. Saat memilih outlet pada form karyawan, CV terisi otomatis. Riwayat karyawan dan surat lama tetap tersimpan.</p>
    <div className="sm:col-span-2"><SubmitButton disabled={Boolean(ownership && !automaticCompany)} pendingLabel="Menyimpan outlet...">{outlet ? "Simpan perubahan outlet" : "Tambah outlet"}</SubmitButton></div>
  </form>;
}
