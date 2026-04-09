import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight } from "@fortawesome/free-solid-svg-icons";
import type { TitanEvent } from "@/features/events/events.types";
import { EventFullDetails } from "./EventFullDetails";

type Props = {
  event: TitanEvent;
};

export function EventPostCard({ event }: Props) {
  return (
    <article className="overflow-hidden border border-outline-variant/30 bg-surface-container-low/70 shadow-[0_0_0_1px_rgba(255,255,255,0.03)]">
      <EventFullDetails event={event} titleLevel="h2" />
      <div className="border-t border-outline-variant/20 px-6 pb-8 pt-2 md:px-10 md:pb-10">
        <Link
          href={`/events/${event._id}`}
          className="inline-flex items-center gap-2 font-headline text-[10px] font-black uppercase tracking-[0.2em] text-primary transition-colors hover:text-primary-container"
        >
          Full event page
          <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
        </Link>
      </div>
    </article>
  );
}
