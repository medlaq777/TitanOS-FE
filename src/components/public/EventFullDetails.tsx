import type { ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faClock,
  faHashtag,
  faLocationDot,
  faTicket,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import type { EventStatus, TitanEvent } from "@/features/events/events.types";
import { formatEventDateTime, formatEventDateTimeRange } from "@/lib/event-display";
import { publicMediaSrc } from "@/lib/media-url";
import { EventParticipationButton } from "./EventParticipationButton";

function statusTone(s: EventStatus): string {
  switch (s) {
    case "LIVE":
      return "border-emerald-500/50 bg-emerald-500/15 text-emerald-300";
    case "ENDED":
      return "border-white/15 bg-white/5 text-on-surface-variant";
    case "CANCELLED":
      return "border-error/40 bg-error/10 text-error";
    default:
      return "border-primary/45 bg-primary/15 text-primary";
  }
}

function statusLabel(s: EventStatus): string {
  switch (s) {
    case "SCHEDULED":
      return "Scheduled";
    case "LIVE":
      return "Live";
    case "ENDED":
      return "Ended";
    case "CANCELLED":
      return "Cancelled";
    default:
      return s;
  }
}

function MetaRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 border-b border-outline-variant/30 py-3 last:border-b-0 sm:grid sm:grid-cols-[minmax(0,8rem)_1fr] sm:gap-4 sm:py-2.5">
      <dt className="font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">{label}</dt>
      <dd className="mt-1 font-body text-sm leading-relaxed text-on-surface sm:mt-0">{children}</dd>
    </div>
  );
}

type Props = {
  event: TitanEvent;
  /** Use `h1` on the standalone detail route for accessibility/SEO. */
  titleLevel?: "h1" | "h2";
};

export function EventFullDetails({ event, titleLevel = "h2" }: Props) {
  const cover = event.imageUrl ? publicMediaSrc(event.imageUrl) ?? event.imageUrl : null;
  const badge = statusLabel(event.status);
  const TitleTag = titleLevel;

  return (
    <>
      {cover ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-container-high">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cover}
            alt=""
            className="h-full w-full object-cover object-[center_28%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2">
            <span
              className={`border px-2.5 py-1 font-headline text-[9px] font-black uppercase tracking-widest ${statusTone(event.status)}`}
            >
              {badge}
            </span>
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden bg-gradient-to-br from-surface-container-high via-surface-container-low to-background px-6 py-8 md:px-8 md:py-10">
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                "radial-gradient(circle at 15% 30%, rgba(229,62,62,0.2), transparent 42%), radial-gradient(circle at 85% 70%, rgba(255,255,255,0.05), transparent 45%)",
            }}
          />
          <div className="relative flex flex-wrap items-center gap-2">
            <span
              className={`border px-2.5 py-1 font-headline text-[9px] font-black uppercase tracking-widest md:text-[10px] ${statusTone(event.status)}`}
            >
              {badge}
            </span>
            <span className="inline-flex items-center gap-1.5 border border-white/10 bg-black/25 px-2.5 py-1 font-headline text-[9px] font-black uppercase tracking-widest text-on-surface backdrop-blur-sm md:text-[10px]">
              <FontAwesomeIcon icon={faCalendarDays} className="h-3 w-3 text-primary" aria-hidden />
              Club event
            </span>
          </div>
          <p className="relative mt-4 font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
            <FontAwesomeIcon icon={faClock} className="mr-1.5 inline h-3 w-3 text-tertiary" aria-hidden />
            {formatEventDateTimeRange(event.startsAt, event.endsAt)}
          </p>
        </div>
      )}

      <div className="space-y-6 px-6 py-8 md:px-10 md:py-10">
        <header className="space-y-4">
          {cover ? (
            <p className="font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
              <FontAwesomeIcon icon={faClock} className="mr-1.5 inline h-3 w-3 text-tertiary" aria-hidden />
              {formatEventDateTimeRange(event.startsAt, event.endsAt)}
            </p>
          ) : null}
          <TitleTag className="font-headline text-2xl font-black uppercase leading-tight tracking-tight text-on-surface md:text-3xl">
            {event.title}
          </TitleTag>
        </header>

        <dl className="rounded-lg border border-outline-variant/25 bg-surface-container-lowest/50 px-4 py-2 md:px-5">
          <MetaRow label="Starts">{formatEventDateTime(event.startsAt)}</MetaRow>
          <MetaRow label="Ends">{event.endsAt ? formatEventDateTime(event.endsAt) : "—"}</MetaRow>
          <MetaRow label="Venue">
            {event.venue ? (
              <span className="inline-flex items-start gap-2">
                <FontAwesomeIcon icon={faLocationDot} className="mt-0.5 h-4 w-4 shrink-0 text-tertiary" aria-hidden />
                {event.venue}
              </span>
            ) : (
              "—"
            )}
          </MetaRow>
          <MetaRow label="Capacity">
            {event.capacity != null && Number.isFinite(event.capacity) ? (
              <span className="inline-flex items-center gap-2">
                <FontAwesomeIcon icon={faTicket} className="h-3.5 w-3.5 text-primary" aria-hidden />
                {event.capacity.toLocaleString()} places
              </span>
            ) : (
              "—"
            )}
          </MetaRow>
          <MetaRow label="Status">{badge}</MetaRow>
        </dl>

        {event.description?.trim() ? (
          <div className="space-y-2">
            <p className="font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
              About this event
            </p>
            <div className="font-body text-sm leading-relaxed text-on-surface-variant">
              <p className="whitespace-pre-wrap">{event.description}</p>
            </div>
          </div>
        ) : null}

        <div className="border-t border-outline-variant/30 pt-6">
          <EventParticipationButton eventId={event._id} />
        </div>

        <footer className="border-t border-outline-variant/30 pt-6 space-y-3 text-[10px] uppercase tracking-widest text-on-surface-variant/90">
          <p className="flex flex-wrap items-center gap-2">
            <FontAwesomeIcon icon={faHashtag} className="h-3 w-3 text-primary" aria-hidden />
            <span className="font-mono text-[11px] text-on-surface-variant">{event._id}</span>
          </p>
          {event.userId ? (
            <p className="flex flex-wrap items-center gap-2">
              <FontAwesomeIcon icon={faUser} className="h-3 w-3 text-tertiary" aria-hidden />
              <span>Organizer ref · {event.userId}</span>
            </p>
          ) : null}
          {event.createdAt ? <p>Record created · {formatEventDateTime(event.createdAt)}</p> : null}
          {event.updatedAt ? <p>Last updated · {formatEventDateTime(event.updatedAt)}</p> : null}
        </footer>
      </div>
    </>
  );
}
