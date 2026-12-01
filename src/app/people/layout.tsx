import type { ReactNode } from "react";
import type { Metadata } from "next";
import { requirePeopleEnabled } from "@/modules/people/session";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"JOJO People",robots:{index:false,follow:false}};
export default function Layout({children}:{children:ReactNode}){requirePeopleEnabled();return <main className="min-h-screen bg-slate-50 text-slate-900"><div className="mx-auto max-w-4xl px-4 py-6 sm:px-8">{children}</div></main>}
