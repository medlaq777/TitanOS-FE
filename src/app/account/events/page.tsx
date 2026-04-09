"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarCheck, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { useAuth } from "@/contexts/AuthContext";
import { eventsService } from "@/features/events/events.service";
import type { TitanEvent } from "@/features/events/events.types";
import { getApiErrorMessage } from "@/services/api";
import { getParticipatingEventIds } from "@/utils/event-participation-storage";
import { formatEventDateTime } from "@/lib/event-display";

export default function AccountEventsPage() {
  const { auth } = useAuth();
  const userId = auth.user?.id || ((auth.user as { _id?: string } | null)?._id ?? "");
  const [events, setEvents] = useState<TitanEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const ids = new Set(getParticipatingEventIds(userId));
      if (ids.size === 0) {
        setEvents([]);
      } else {
        const all = await eventsService.list();
        setEvents(all.filter((ev) => ids.has(ev._id)));
      }
    } catch (e) {
      setError(getApiErrorMessage(e, "Unable to load your events"));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const sorted = useMemo(() => {
    return [...events].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  }, [events]);

  return (
    <RoleGuard route="/account/events">
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <FontAwesomeIcon icon={faCalendarCheck} className="h-6 w-6 text-primary" />
            <h1 className="font-headline text-4xl font-black uppercase tracking-tighter">My events</h1>
          </div>
          <p className="font-body text-sm tracking-wide text-neutral-400">Events you marked as participating from the public pages.</p>
        </div>

        {loading ? (
          <div className="flex items-center gap-3 py-12 text-xs uppercase tracking-widest text-neutral-400">
            <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin text-primary" />
            Loading…
          </div>
        ) : null}
        {error ? <div className="border border-error/30 bg-error/5 p-4 text-xs uppercase tracking-widest text-error">{error}</div> : null}

        {!loading && !error ? (
          <div className="space-y-4">
            {sorted.map((ev) => (
              <article
                key={ev._id}
                className="flex flex-col gap-3 border border-outline-variant/30 bg-surface-container-low/70 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="space-y-1">
                  <p className="font-headline text-lg font-black uppercase tracking-tight text-on-surface">{ev.title}</p>
                  <p className="text-xs uppercase tracking-widest text-on-surface-variant">
                    {formatEventDateTime(ev.startsAt)}
                    {ev.venue ? ` · ${ev.venue}` : ""}
                  </p>
                </div>
                <Link
                  href={`/events/${ev._id}`}
                  className="inline-flex items-center gap-2 font-headline text-[10px] font-black uppercase tracking-[0.2em] text-primary hover:text-primary-container"
                >
                  Open event
                </Link>
              </article>
            ))}
            {sorted.length === 0 ? (
              <div className="border border-outline-variant/30 py-12 text-center text-xs uppercase tracking-widest text-on-surface-variant">
                No participating events yet. Join one from the public events page.
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </RoleGuard>
  );
}
