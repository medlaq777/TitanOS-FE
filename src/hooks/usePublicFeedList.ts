"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { PUBLIC_FEED_GUEST_LIMIT, PUBLIC_FEED_MEMBER_PAGE_SIZE } from "@/lib/public-feed-limits";

/**
 * Public events/articles: guests see up to {@link PUBLIC_FEED_GUEST_LIMIT} items + login CTA;
 * signed-in users get paged slices of {@link PUBLIC_FEED_MEMBER_PAGE_SIZE}.
 */
export function usePublicFeedList<T>(items: T[]) {
  const { isAuthenticated, auth } = useAuth();
  const pathname = usePathname();
  const [page, setPage] = useState(1);
  const paginationScrollGateRef = useRef(true);

  const authReady = !auth.isLoading;
  const asMember = authReady && isAuthenticated;

  const totalPages = useMemo(() => {
    if (!asMember) return 1;
    return Math.max(1, Math.ceil(items.length / PUBLIC_FEED_MEMBER_PAGE_SIZE));
  }, [items.length, asMember]);

  useEffect(() => {
    setPage((p) => Math.min(p, totalPages));
  }, [totalPages]);

  const displayItems = useMemo(() => {
    if (asMember) {
      const start = (page - 1) * PUBLIC_FEED_MEMBER_PAGE_SIZE;
      return items.slice(start, start + PUBLIC_FEED_MEMBER_PAGE_SIZE);
    }
    return items.slice(0, PUBLIC_FEED_GUEST_LIMIT);
  }, [items, asMember, page]);

  const showLoginGate = authReady && !isAuthenticated && items.length > PUBLIC_FEED_GUEST_LIMIT;
  const showPagination = asMember && items.length > PUBLIC_FEED_MEMBER_PAGE_SIZE;

  const loginHref = `/auth/login?from=${encodeURIComponent(pathname || "/")}`;

  useEffect(() => {
    if (showPagination) paginationScrollGateRef.current = true;
  }, [showPagination]);

  useEffect(() => {
    if (!showPagination) return;
    if (typeof window === "undefined") return;
    if (paginationScrollGateRef.current) {
      paginationScrollGateRef.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page, showPagination]);

  return {
    displayItems,
    showLoginGate,
    showPagination,
    page,
    setPage,
    totalPages,
    loginHref,
    authLoading: auth.isLoading,
    asMember,
    guestLimit: PUBLIC_FEED_GUEST_LIMIT,
    memberPageSize: PUBLIC_FEED_MEMBER_PAGE_SIZE,
  };
}
