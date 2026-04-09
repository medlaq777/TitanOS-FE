"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faReceipt,
  faFutbol,
  faNewspaper,
  faSpinner,
  faUserGear,
  faIdCard,
  faBox,
  faFolderTree,
  faListUl,
  faCalendarDays,
  faPeopleGroup,
  faImages,
  faArrowRight,
  faLayerGroup } from
"@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  getDashboardNavCountsCached,
  subscribeDashboardNavCountsInvalidate } from
"@/lib/dashboard-nav-counts";
import type { DashboardRoute } from "@/lib/permissions";
import { cn } from "@/lib/utils";

type OverviewModule = {
  route: DashboardRoute;
  label: string;
  sub: string;
  icon: IconDefinition;
};

type OverviewSection = {
  id: string;
  title: string;
  blurb: string;
  modules: OverviewModule[];
};

const OVERVIEW_SECTIONS: OverviewSection[] = [
{
  id: "people",
  title: "People & access",
  blurb: "Accounts, roles, and loyalty windows.",
  modules: [
  { route: "/dashboard/users", label: "Users", sub: "Platform accounts", icon: faUserGear },
  { route: "/dashboard/loyalty", label: "Loyalty program", sub: "Tiers & validity", icon: faIdCard }]

},
{
  id: "commerce",
  title: "Commerce",
  blurb: "Catalog, taxonomy, and order pipeline.",
  modules: [
  { route: "/dashboard/products", label: "Products", sub: "Shop catalog", icon: faBox },
  { route: "/dashboard/categories", label: "Categories", sub: "Taxonomy", icon: faFolderTree },
  { route: "/dashboard/orders", label: "Orders", sub: "Commerce pipeline", icon: faReceipt },
  { route: "/dashboard/order-items", label: "Order items", sub: "Line items", icon: faListUl }]

},
{
  id: "operations",
  title: "Matchday & venue",
  blurb: "Fixtures, stadium events, and admission.",
  modules: [
  { route: "/dashboard/matches", label: "Matches", sub: "Fixtures", icon: faFutbol },
  { route: "/dashboard/events", label: "Events", sub: "Stadium & club", icon: faCalendarDays },
  { route: "/dashboard/teams", label: "Teams", sub: "Club profile & venue", icon: faPeopleGroup }]

},
{
  id: "content",
  title: "Content & media",
  blurb: "Editorial and gallery assets.",
  modules: [
  { route: "/dashboard/articles", label: "Articles", sub: "Editorial", icon: faNewspaper },
  { route: "/dashboard/galleries", label: "Galleries", sub: "Media sets", icon: faImages }]

}];


function ModuleStatCard({
  module: m,
  value,
  loading




}: {module: OverviewModule;value: string;loading: boolean;}) {
  return (
    <Link
      href={m.route}
      className={cn(
        "group relative flex flex-col overflow-hidden border border-outline-variant/30 bg-surface-container-low/55",
        "shadow-[0_8px_32px_rgba(0,0,0,0.22)] transition-all duration-300",
        "hover:border-primary/45 hover:shadow-[0_16px_48px_rgba(0,0,0,0.32)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      )}
      aria-label={`${m.label}: ${loading ? "loading" : value}. ${m.sub}. Open module.`}>
      
      <div className="h-0.5 w-full bg-gradient-to-r from-primary-container/85 via-primary/35 to-transparent" />
      <div className="flex flex-1 flex-col gap-4 p-5 md:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-primary/25 bg-primary/10 text-primary transition-colors group-hover:border-primary/40 group-hover:bg-primary/15">
            <FontAwesomeIcon icon={m.icon} className="h-4 w-4" aria-hidden />
          </div>
          <span className="mt-1 text-primary opacity-0 transition-all group-hover:opacity-100" aria-hidden>
            <FontAwesomeIcon icon={faArrowRight} className="h-3.5 w-3.5 -translate-x-1 transition-transform group-hover:translate-x-0" />
          </span>
        </div>
        <div>
          <p className="font-headline text-[10px] font-bold uppercase tracking-[0.22em] text-on-surface-variant">{m.label}</p>
          <p
            className={cn(
              "mt-2 font-headline text-3xl font-black tabular-nums tracking-tighter text-on-surface md:text-[2rem]",
              loading && "text-on-surface-variant/50"
            )}>
            
            {value}
          </p>
          <p className="mt-2 font-body text-xs leading-snug text-on-surface-variant/85">{m.sub}</p>
        </div>
      </div>
    </Link>);

}

export default function DashboardOverviewPage() {
  const [counts, setCounts] = useState<Partial<Record<DashboardRoute, number>>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const next = await getDashboardNavCountsCached();
      if (!cancelled) {
        setCounts(next);
        setLoading(false);
      }
    };
    void load();
    const unsub = subscribeDashboardNavCountsInvalidate(() => {
      void (async () => {
        const next = await getDashboardNavCountsCached();
        if (!cancelled) setCounts(next);
      })();
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  return (
    <RoleGuard route="/dashboard">
      <div className="animate-in fade-in zoom-in space-y-12 duration-500">
        <header className="border-b border-white/10 pb-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-headline text-[10px] font-bold uppercase tracking-[0.35em] text-primary">Operations</p>
              <h1 className="mt-2 font-headline text-3xl font-black uppercase tracking-tighter text-on-surface md:text-4xl">
                Admin control center
        </h1>
              <p className="mt-2 max-w-xl font-body text-sm leading-relaxed text-on-surface-variant">
                TitanOS overview — jump into any module. Totals mirror live list APIs when the backend is reachable.
              </p>
            </div>
            <span className="inline-flex w-fit items-center border border-primary/30 bg-primary/10 px-3 py-1.5 font-headline text-[10px] font-black uppercase tracking-widest text-primary">
              Admin
            </span>
      </div>
        </header>

        {loading ?
        <div className="flex items-center gap-3 rounded border border-outline-variant/25 bg-surface-container-low/40 px-4 py-3 font-headline text-xs uppercase tracking-widest text-on-surface-variant">
            <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin text-primary" />
            Syncing module counts…
          </div> :
        null}

        <div className="space-y-12">
          {OVERVIEW_SECTIONS.map((section) =>
          <section key={section.id} aria-labelledby={`section-${section.id}`}>
              <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-outline-variant/40 bg-surface-container-high/80 text-on-surface-variant">
                    <FontAwesomeIcon icon={faLayerGroup} className="h-3.5 w-3.5" aria-hidden />
                  </span>
                  <div>
                    <h2 id={`section-${section.id}`} className="font-headline text-sm font-black uppercase tracking-tight text-on-surface">
                      {section.title}
                  </h2>
                    <p className="mt-0.5 font-body text-xs text-on-surface-variant/90">{section.blurb}</p>
                  </div>
                </div>
              </div>
              <div
              className={cn(
                "grid gap-4",
                section.modules.length === 1 ?
                "sm:max-w-sm" :
                section.modules.length === 2 ?
                "sm:grid-cols-2" :
                section.modules.length === 3 ?
                "sm:grid-cols-2 lg:grid-cols-3" :
                "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              )}>
              
                {section.modules.map((m) => {
                const n = counts[m.route];
                const value = loading ? "—" : typeof n === "number" ? String(n) : "0";
                return <ModuleStatCard key={m.route} module={m} value={value} loading={loading} />;
                  })}
                </div>
            </section>
          )}
        </div>

        <footer className="border-t border-white/10 pt-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="font-headline text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">Module routing</h3>
            <p className="max-w-2xl font-body text-xs leading-relaxed text-on-surface-variant/80 sm:text-right">
              Failed requests surface as <span className="tabular-nums text-on-surface-variant">0</span>. Each module page repeats its total under the title.
            </p>
          </div>
        </footer>
          </div>
    </RoleGuard>);

}
