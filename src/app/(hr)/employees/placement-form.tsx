"use client";
import { useState } from "react";
import type { SelectOption } from "@/modules/master-data/queries";
import { transferEmployeeAction } from "@/modules/finance/actions";
import { SubmitButton } from "@/components/ui/form";
import { inputClass } from "@/components/ui/primitives";
export default function PlacementForm({
  id,
  today,
  brands,
  companies,
  positions,
  locations,
}: {
  id: number;
  today: string;
  brands: SelectOption[];
  companies: SelectOption[];
  positions: SelectOption[];
  locations: { id: number; name: string; brand_id: number | null; company_id?: number | null }[];
}) {
  const [brand, setBrand] = useState("");
  const [location, setLocation] = useState("");
  const mappedCompany = locations.find(l => String(l.id) === location)?.company_id;
  return (
    <form action={transferEmployeeAction} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="employeeId" value={id} />
      <label className="grid gap-1 text-sm">
        Brand tujuan
        <select
          required
          className={inputClass}
          value={brand}
          onChange={(e) => {
            setBrand(e.target.value);
            setLocation("");
          }}
        >
          <option value="">Pilih brand</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Outlet
        <select
          required
          name="locationId"
          className={inputClass}
          value={location}
          onChange={(e) => { setLocation(e.target.value); }}
          disabled={!brand}
        >
          <option value="">Pilih outlet</option>
          {locations
            .filter((l) => l.brand_id === null || String(l.brand_id) === brand)
            .map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        CV tujuan
        <input type="hidden" name="companyId" value={mappedCompany ?? ""} />
        <input readOnly aria-label="CV tujuan otomatis" className={inputClass} value={companies.find(c=>c.id===mappedCompany)?.name ?? ""} placeholder="Terisi setelah memilih outlet" />
        {location && !mappedCompany ? <span role="alert" className="text-xs text-amber-700">CV outlet belum diatur. Lengkapi Master Data → Outlet & CV terlebih dahulu.</span> : <span className="text-xs text-slate-500">Terisi otomatis dari outlet.</span>}

      </label>
      <label className="grid gap-1 text-sm">
        Jabatan
        <select required name="positionId" className={inputClass}>
          <option value="">Pilih jabatan</option>
          {positions.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>

      <label className="grid gap-1 text-sm">
        Tanggal berlaku
        <input
          type="date"
          readOnly
          name="effectiveDate"
          value={today}
          className={inputClass}
        />
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">
        Alasan mutasi
        <textarea
          required
          minLength={10}
          maxLength={500}
          name="reason"
          defaultValue="perbaikan data awal"
          className={inputClass}
        />
      </label>
      <p className="text-xs text-slate-500 sm:col-span-2">
        Mutasi berlaku hari ini. Tidak mengubah perusahaan penerbit pada
        snapshot surat lama atau nominal gaji.
      </p>
      <div>
        <SubmitButton disabled={!mappedCompany} pendingLabel="Mencatat mutasi...">
          Simpan mutasi
        </SubmitButton>
      </div>
    </form>
  );
}
