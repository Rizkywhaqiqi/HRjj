import type {ReactNode} from "react";
import Link from "next/link";
import {requirePeople} from "@/modules/people/session";
import {logoutPeople} from "@/modules/people/actions";
export default async function Layout({children}:{children:ReactNode}){await requirePeople();return <div className="space-y-6"><header className="flex flex-wrap items-center justify-between gap-3"><Link href="/people" className="text-xl font-bold text-red-700">JOJO People</Link><form action={logoutPeople}><button className="rounded-full border px-4 py-2 text-sm">Keluar</button></form></header><nav aria-label="Layanan karyawan" className="flex flex-wrap gap-2 text-sm">{[["/people","Beranda"],["/people/profile","Profil"],["/people/contracts","Kontrak"],["/people/requests","Pengajuan"]].map(([href,label])=><Link key={href} href={href} className="rounded-full border bg-white px-4 py-2">{label}</Link>)}</nav>{children}</div>}
