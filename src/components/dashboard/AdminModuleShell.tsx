"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import type { DashboardRoute } from "@/lib/permissions";
import { useDashboardRouteCount } from "@/hooks/useDashboardRouteCount";
import { DashboardStatLine } from "@/components/dashboard/DashboardStatLine";

interface AdminModuleShellProps {
  icon: IconDefinition;
  title: string;
  subtitle: string;

  dashboardRoute?: DashboardRoute;

  totalCount?: number;
  statLabel?: string;
  children: React.ReactNode;
}

export function AdminModuleShell({
  icon,
  title,
  subtitle,
  dashboardRoute,
  totalCount,
  statLabel = "Total records",
  children
}: AdminModuleShellProps) {
  const fromApi = useDashboardRouteCount(dashboardRoute);
  const stat = totalCount !== undefined ? totalCount : fromApi;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <FontAwesomeIcon icon={icon} className="w-6 h-6 text-primary" />
          <h1 className="text-4xl font-headline font-black tracking-tighter uppercase">{title}</h1>
        </div>
        <p className="text-neutral-400 font-body text-sm tracking-wide">{subtitle}</p>
        {dashboardRoute || totalCount !== undefined ? <DashboardStatLine label={statLabel} value={stat} /> : null}
      </div>
      {children}
    </div>);

}
