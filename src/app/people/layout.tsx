import { connection } from "next/server";
import type { ReactNode } from "react";
import type { Metadata } from "next";
import { requirePeopleEnabled } from "@/modules/people/session";
export const instant = false;
export const metadata:Metadata={title:"JOJO People",manifest:"/people-manifest.webmanifest",robots:{index:false,follow:false}};
export default async function Layout({children}:{children:ReactNode}){await connection();requirePeopleEnabled();return <main className="min-h-screen bg-slate-50 text-slate-900"><div className="mx-auto max-w-4xl px-4 py-6 sm:px-8">{children}</div></main>}
