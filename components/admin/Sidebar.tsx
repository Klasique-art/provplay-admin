"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { navGroups } from "@/config/admin-pages";

export function Sidebar({ mobile = false, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const activeLinkRef = useRef<HTMLAnchorElement | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      activeLinkRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pathname]);
  return (
    <aside className={`${mobile ? "flex h-full w-[min(86vw,320px)]" : "sticky top-0 hidden h-screen md:flex"} flex-col overflow-hidden border-r border-[#162A5C] bg-[#050A1A] text-white`}>
      <div className="flex h-16 shrink-0 items-center border-b border-white/10">
        <Link className="flex min-w-0 flex-1 items-center gap-3 px-5" href="/" aria-label="ProvPlay Control home" onClick={onNavigate}>
          <span className="grid size-9 place-items-center rounded-[10px] bg-[#E6B800] text-lg font-extrabold text-[#050A1A] shadow-[0_0_0_3px_rgba(230,184,0,.12)]">P</span>
          <span className="grid gap-1 leading-none"><strong className="text-lg tracking-tight">ProvPlay</strong><small className="text-[11px] font-bold tracking-[.18em] text-[#A3B8D9]">CONTROL</small></span>
        </Link>
        {mobile ? <button aria-label="Close navigation" className="mr-3 grid size-10 place-items-center rounded-lg text-lg font-bold text-slate-300 hover:bg-white/10 hover:text-white" onClick={onNavigate} type="button">X</button> : null}
      </div>
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 [scrollbar-color:#334155_transparent] [scrollbar-width:thin]" aria-label="Administration">
        {navGroups.map((group) => (
          <section className="mb-5" key={group.label}>
            <h2 className="mx-2.5 mb-2 text-xs font-bold uppercase tracking-[.11em] text-[#8197BA]">{group.label}</h2>
            {group.items.map((item) => {
              const active = pathname === item.href;
              return (
                <Link className={`my-0.5 flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium ${active ? "bg-[#162A5C] text-white shadow-[inset_3px_0_#E6B800]" : "text-slate-300 hover:bg-white/5 hover:text-white"}`} href={item.href} key={item.href} aria-current={active ? "page" : undefined} onClick={onNavigate} ref={active ? activeLinkRef : undefined}>
                  <span className={`grid size-7 shrink-0 place-items-center rounded-md text-[10px] font-extrabold ${active ? "bg-[#E6B800]/15 text-[#F5D033]" : "bg-white/5 text-[#A3B8D9]"}`}>{item.short}</span>{item.label}
                </Link>
              );
            })}
          </section>
        ))}
      </nav>
      <div className="flex h-16 shrink-0 items-center gap-3 border-t border-white/10 px-5">
        <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_0_4px_rgba(66,211,146,.12)]" />
        <div className="grid gap-0.5"><strong className="text-sm">Production</strong><small className="text-xs text-[#8197BA]">All systems operational</small></div>
      </div>
    </aside>
  );
}
