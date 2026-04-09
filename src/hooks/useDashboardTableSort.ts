"use client";

import { useCallback, useState } from "react";
import type { SortDirection } from "@/lib/sort-utils";




export function useDashboardTableSort<K extends string>() {
  const [sortKey, setSortKey] = useState<K | null>(null);
  const [dir, setDir] = useState<SortDirection>("asc");

  const toggleSort = useCallback(
    (key: K) => {
      setSortKey((prev) => {
        if (prev === key) {
          setDir((d) => d === "asc" ? "desc" : "asc");
          return key;
        }
        setDir("asc");
        return key;
      });
    },
    []
  );

  return { sortKey, dir, toggleSort };
}
