"use client";
import Link from "next/link";
import {usePathname,useSearchParams} from "next/navigation";
import {ChevronRight} from "lucide-react";
import type {NavSection} from "@/core/module-registry";
import {pageContext} from "@/core/navigation";
export function PageContext({sections}:{sections:NavSection[]}){
 const pathname=usePathname(),search=useSearchParams().toString();
 const {section,item,child}=pageContext(sections,pathname,search);
 return <nav aria-label="Jejak halaman" className="min-w-0 text-xs text-slate-500"><ol className="flex min-w-0 items-center gap-2">
  {section!==item?.label && <li className="shrink-0 font-medium">{section}</li>}
  {section!==item?.label && item && <li aria-hidden="true"><ChevronRight size={14}/></li>}
  {item ? <li className="min-w-0 truncate">{child ? <Link href={item.href} className="rounded font-semibold text-brand-700 hover:underline">{item.label}</Link> : <span className="font-semibold text-slate-800">{item.label}</span>}</li> : null}
  {child && <><li aria-hidden="true"><ChevronRight size={14}/></li><li className="min-w-0 truncate font-semibold text-slate-800">{child}</li></>}
  {!item && <li className="truncate font-semibold text-slate-800">{pathname==='/ganti-password'?'Ganti password':'Halaman aplikasi'}</li>}
 </ol></nav>;
}
