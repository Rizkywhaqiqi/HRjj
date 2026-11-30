import { WorkspaceParticles } from "@/components/motion/workspace-particles";
import { MotionPreference } from "@/components/motion/motion-preference";
import { SubmitButton } from "@/components/ui/form";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { KeyRound, LogOut } from "lucide-react";
import type { NavSection } from "@/core/module-registry";
import type { SessionUser } from "@/types/database";
import { logoutAction } from "@/modules/users/actions";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Badge, cn } from "@/components/ui/primitives";
import { PageContext } from "./page-context";
import { MobileNav } from "./mobile-nav";
import { NavSectionGroups } from "./nav-section-groups";

function BrandMark() {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <BrandLogo className="w-16" sizes="64px" />
      <div className="min-w-0">
        <p className="text-xs font-bold tracking-[0.16em] text-brand-700">
          JOJO GROUP
        </p>
        <p className="text-xs font-medium text-slate-500">
          Dokumentasi karyawan
        </p>
      </div>
    </div>
  );
}

function SidebarNav({ sections }: { sections: NavSection[] }) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 pb-4"
    >
      <Suspense
        fallback={
          <div className="space-y-3 px-3" aria-hidden="true">
            {sections.map((section) => (
              <div
                key={section.label}
                className="h-9 animate-pulse rounded-lg bg-slate-100"
              />
            ))}
          </div>
        }
      >
        <NavSectionGroups sections={sections} idPrefix="desktop-nav" />
      </Suspense>
    </nav>
  );
}

function ScopeBadge({ user }: { user: SessionUser }) {
  if (user.scopeAll) {
    return <Badge tone="brand">Semua brand</Badge>;
  }

  return (
    <Badge tone="neutral">
      {user.brandIds.length === 0
        ? "Tanpa akses brand"
        : `${user.brandIds.length} brand`}
    </Badge>
  );
}

export function AppShell({
  user,
  sections,
  children,
}: {
  user: SessionUser;
  sections: NavSection[];
  children: ReactNode;
}) {
  return (
    <div className="hr-workspace relative isolate min-h-dvh bg-surface lg:grid lg:grid-cols-[17.5rem_minmax(0,1fr)]">
      <a href="#main-content" className="fixed left-4 top-3 z-50 -translate-y-24 rounded-xl bg-brand-800 px-4 py-3 text-white focus:translate-y-0">Lewati navigasi ke isi halaman</a>
      <WorkspaceParticles />
      <aside className="hidden border-r border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="px-5 py-5">
          <BrandMark />
        </div>
        <SidebarNav sections={sections} />
        <div className="border-t border-slate-200 p-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="truncate text-sm font-semibold text-slate-900">
              {user.name}
            </p>
            <p className="truncate text-xs text-slate-500">{user.roleName}</p>
            <div className="mt-2">
              <ScopeBadge user={user} />
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <MotionPreference />
            <Link
              href="/ganti-password"
              className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              <KeyRound aria-hidden="true" size={15} />
              Ganti password
            </Link>
            <form action={logoutAction}>
              <SubmitButton
                unstyled
                className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
              >
                <LogOut aria-hidden="true" size={15} />
                Keluar
              </SubmitButton>
            </form>
          </div>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur lg:min-h-[4.5rem] lg:px-8 lg:py-3">
          <div className="lg:hidden"><BrandMark /></div>
          <div className="hidden min-w-0 lg:block"><Suspense fallback={<div className="h-4 w-48 rounded bg-slate-100"/>}><PageContext sections={sections}/></Suspense></div>
          <div className="hidden shrink-0 items-center gap-3 lg:flex"><ScopeBadge user={user}/><span className="max-w-48 truncate text-xs font-medium text-slate-500">{user.roleName}</span></div>
          <div className="lg:hidden"><MobileNav
            sections={sections}
            user={{ name: user.name, roleName: user.roleName }}
          /></div>
        </header>
        <div className="border-b border-slate-100 bg-white px-4 py-2.5 lg:hidden"><Suspense fallback={<div className="h-4 w-40 rounded bg-slate-100"/>}><PageContext sections={sections}/></Suspense></div>
        <main
          id="main-content"
          tabIndex={-1}
          className={cn(
            "mx-auto w-full min-w-0 max-w-7xl flex-1 px-4 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]",
            "sm:px-6 lg:px-8",
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
