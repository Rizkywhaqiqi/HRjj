"use client";
import { activeNavigationItem } from "@/core/navigation";

import { useState } from "react";
import Link, { useLinkStatus } from "next/link";
import { ChevronDown, Loader2 } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import type { NavSection } from "@/core/module-registry";
import { NavIcon } from "@/components/ui/nav-icon";

export function NavSectionGroups({
  sections,
  idPrefix,
  onNavigate,
  mobile = false,
}: {
  sections: NavSection[];
  idPrefix: string;
  onNavigate?: () => void;
  mobile?: boolean;
}) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const activeHref = activeNavigationItem(sections.flatMap(s=>s.items),pathname,search)?.href;
  const activeSection = sections.find((section) =>
    section.items.some((item) => item.href === activeHref),
  )?.label;

  return (
    <>
      {sections.map((section, index) => (
        <NavSectionGroup
          key={`${section.label}-${section.label===activeSection?activeHref:"inactive"}`}
          section={section}
          sectionId={`${idPrefix}-${index}`}
          activeHref={activeHref}
          isActiveSection={section.label === activeSection}
          onNavigate={onNavigate}
          mobile={mobile}
        />
      ))}
    </>
  );
}

function NavSectionGroup({
  section,
  sectionId,
  activeHref,
  isActiveSection,
  onNavigate,
  mobile,
}: {
  section: NavSection;
  sectionId: string;
  activeHref: string | undefined;
  isActiveSection: boolean;
  onNavigate?: () => void;
  mobile: boolean;
}) {
  const [openOverride,setOpenOverride]=useState<boolean|null>(null);
  const open=openOverride??isActiveSection;
  const direct=section.standalone || section.items.length===1;

  return (
    <section>
      {direct ? null : (
        <button
          type="button"
          aria-label={section.label}
          title={`${open ? "Tutup" : "Buka"} menu ${section.label}`}
          aria-expanded={open}
          aria-controls={`${sectionId}-items`}
          onClick={()=>setOpenOverride(!open)}
          className={`flex w-full items-center gap-2 rounded-lg px-3 ${
            mobile ? "min-h-11 py-3" : "min-h-11 py-2"
          } text-left text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
            isActiveSection
              ? "bg-slate-100/80 text-brand-800"
              : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
          }`}
        >
          <span>{section.label}</span>
          <ChevronDown
            aria-hidden="true"
            size={14}
            className={`ml-auto shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
      )}
      <ul
        id={`${sectionId}-items`}
        hidden={!direct && !open}
        className={
          direct
            ? "space-y-1"
            : "ml-3 mt-1 space-y-1 border-l border-slate-200 pl-2"
        }
      >
        {section.items.map((item) => {
          const isActive = item.href === activeHref;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 ${
                  mobile ? "min-h-11 py-3" : "min-h-11 py-2"
                } text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600 ${
                  isActive
                    ? "bg-brand-50 text-brand-900 ring-1 ring-inset ring-brand-200 shadow-sm"
                    : "text-slate-600 hover:bg-brand-50 hover:text-brand-700"
                }`}
              >
                <NavIcon name={item.icon} className="shrink-0" />
                <span className="min-w-0 flex-1 break-words leading-5">{item.label}</span>
                <NavigationPending active={isActive} />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function NavigationPending({active}:{active:boolean}) {
 const {pending}=useLinkStatus();
 return <span aria-hidden="true" className="flex h-4 w-4 shrink-0 items-center justify-center">{pending ? <Loader2 size={14} className="animate-spin motion-reduce:animate-none"/> : active ? <span className="h-1.5 w-1.5 rounded-full bg-brand-600"/> : null}</span>;
}
