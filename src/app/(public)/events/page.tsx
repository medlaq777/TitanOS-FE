"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarDays, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { eventsService } from "@/features/events/events.service";
import { TitanEvent } from "@/features/events/events.types";
import { getApiErrorMessage } from "@/services/api";
import { EventPostCard } from "@/components/public/EventPostCard";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { usePublicFeedList } from "@/hooks/usePublicFeedList";

function startsAtMs(ev: TitanEvent): number {
  const t = Date.parse(ev.startsAt);
  return Number.isFinite(t) ? t : 0;
}

export default function PublicEventsPage() {
  const [events, setEvents] = useState<TitanEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await eventsService.list();
        if (!cancelled) setEvents(data);
      } catch (e) {
        if (!cancelled) setError(getApiErrorMessage(e, "Events feed unavailable"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const sorted = useMemo(() => {
    return [...events].sort((a, b) => startsAtMs(a) - startsAtMs(b));
  }, [events]);

  const {
    displayItems,
    showLoginGate,
    showPagination,
    page,
    setPage,
    totalPages,
    loginHref,
    asMember,
    authLoading,
    guestLimit,
    memberPageSize,
  } = usePublicFeedList(sorted);

  const meta = useMemo(() => {
    const n = sorted.length;
    return n === 1 ? "1 event" : `${n} events`;
  }, [sorted.length]);

  return (
    <main className="min-h-screen bg-background pb-20 pt-28">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 md:px-12">
        <header className="mb-12 border-b border-white/10 pb-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-primary/35 bg-primary/10">
                <FontAwesomeIcon icon={faCalendarDays} className="h-7 w-7 text-primary" />
              </div>
              <div>
                <p className="font-headline text-[10px] font-bold uppercase tracking-[0.35em] text-primary">Club calendar</p>
                <h1 className="mt-2 font-headline text-4xl font-black uppercase tracking-tighter text-on-surface md:text-5xl">
                  Events
                </h1>
                <p className="mt-3 max-w-xl font-body text-sm leading-relaxed text-on-surface-variant">
                  Full event details from your API — soonest dates first. Guests see a preview; members can page through the full list.
                </p>
                {!loading && !error ? (
                  <div className="mt-4 space-y-1">
                    <p className="font-body text-xs uppercase tracking-widest text-on-surface-variant/80">{meta}</p>
                    {!authLoading && !asMember && sorted.length > guestLimit ? (
                      <p className="font-body text-[10px] uppercase tracking-widest text-on-surface-variant/60">
                        Preview: first {guestLimit} of {sorted.length} — sign in for the rest
                      </p>
                    ) : null}
                    {asMember && sorted.length > memberPageSize ? (
                      <p className="font-body text-[10px] uppercase tracking-widest text-on-surface-variant/60">
                        Page {page} of {totalPages} · {memberPageSize} per page
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        {loading ? (
          <div className="flex items-center gap-3 py-20 text-xs uppercase tracking-widest text-on-surface-variant">
            <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-primary" />
            Loading events…
          </div>
        ) : null}
        {error ? (
          <div className="border border-error/30 bg-error/5 p-4 text-xs uppercase tracking-widest text-error">{error}</div>
        ) : null}

        {!loading && !error ? (
          <>
            <div className="flex flex-col gap-10 md:gap-12">
              {displayItems.map((ev) => (
                <EventPostCard key={ev._id} event={ev} />
              ))}
              {sorted.length === 0 ? (
                <div className="border border-outline-variant/30 py-16 text-center text-sm text-on-surface-variant">
                  No events scheduled. Check back soon.
                </div>
              ) : null}
            </div>

            {showLoginGate ? (
              <div className="mt-10 flex flex-col items-center gap-4 border-t border-outline-variant/30 pt-10">
                <p className="text-center font-body text-xs uppercase tracking-widest text-on-surface-variant">
                  Sign in to see all {sorted.length} events and use pagination.
                </p>
                <Button asChild className="rounded-none font-headline text-xs font-black uppercase tracking-widest">
                  <Link href={loginHref}>Show more</Link>
                </Button>
              </div>
            ) : null}

            {showPagination ? (
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
                className="mt-10 border-t border-outline-variant/30 pt-6"
              />
            ) : null}
          </>
        ) : null}
      </div>
    </main>
  );
}
