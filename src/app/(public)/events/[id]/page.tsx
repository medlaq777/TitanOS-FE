"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { eventsService } from "@/features/events/events.service";
import { TitanEvent } from "@/features/events/events.types";
import { getApiErrorMessage } from "@/services/api";
import { EventFullDetails } from "@/components/public/EventFullDetails";

export default function PublicEventDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [ev, setEv] = useState<TitanEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await eventsService.getById(id);
        if (!cancelled) setEv(data);
      } catch (e) {
        if (!cancelled) setError(getApiErrorMessage(e, "Event not found"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <main className="min-h-screen bg-background pb-20 pt-28">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 md:px-12">
        <Link
          href="/events"
          className="mb-8 inline-flex items-center gap-2 font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant transition-colors hover:text-primary"
        >
          <FontAwesomeIcon icon={faArrowLeft} className="h-3 w-3" aria-hidden />
          All events
        </Link>

        {loading ? (
          <div className="flex items-center gap-3 py-16 text-xs uppercase tracking-widest text-on-surface-variant">
            <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-primary" />
            Loading event…
          </div>
        ) : null}
        {error ? (
          <div className="border border-error/30 bg-error/5 p-4 text-xs uppercase tracking-widest text-error">{error}</div>
        ) : null}

        {ev && !loading && !error ? (
          <article className="overflow-hidden border border-outline-variant/30 bg-surface-container-low/70 shadow-[0_0_0_1px_rgba(255,255,255,0.03)]">
            <EventFullDetails event={ev} titleLevel="h1" />
          </article>
        ) : null}
      </div>
    </main>
  );
}
