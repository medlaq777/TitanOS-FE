"use client";

import { useEffect, useState } from "react";
import type { DashboardRoute } from "@/lib/permissions";
import {
  getDashboardNavCountsCached,
  subscribeDashboardNavCountsInvalidate } from
"@/lib/dashboard-nav-counts";


export function useDashboardRouteCount(route: DashboardRoute | undefined): number | undefined {
  const [n, setN] = useState<number | undefined>();

  useEffect(() => {
    if (!route) {
      setN(undefined);
      return;
    }
    let cancelled = false;
    const load = () => {
      void getDashboardNavCountsCached().then((m) => {
        if (!cancelled) setN(m[route]);
      });
    };
    load();
    const unsub = subscribeDashboardNavCountsInvalidate(load);
    return () => {
      cancelled = true;
      unsub();
    };
  }, [route]);

  return n;
}
