import {requirePeople} from "@/modules/people/session";
export default async function Page(){await requirePeople();return <section className="space-y-3 rounded-xl border bg-white p-5"><h1 className="text-2xl font-semibold">Slip gaji</h1><p>Belum tersedia. Slip gaji hanya akan ditampilkan setelah publikasi resmi HRenter terintegrasi.</p></section>}
