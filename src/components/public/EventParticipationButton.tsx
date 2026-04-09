"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { addParticipatingEvent, isParticipatingInEvent } from "@/utils/event-participation-storage";

type Props = {
  eventId: string;
};

export function EventParticipationButton({ eventId }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const { auth, isAuthenticated } = useAuth();
  const userId = auth.user?.id || ((auth.user as { _id?: string } | null)?._id ?? "");
  const [joinedNow, setJoinedNow] = useState(false);

  const joined = useMemo(() => {
    if (!userId) return false;
    return joinedNow || isParticipatingInEvent(userId, eventId);
  }, [userId, eventId, joinedNow]);

  const handleClick = () => {
    if (!isAuthenticated || !userId) {
      const from = pathname || `/events/${eventId}`;
      router.push(`/auth/login?from=${encodeURIComponent(from)}`);
      return;
    }
    addParticipatingEvent(userId, eventId);
    setJoinedNow(true);
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        type="button"
        onClick={handleClick}
        disabled={joined}
        className="rounded-none font-headline text-[10px] font-black uppercase tracking-[0.2em]"
      >
        {joined ? "Participating" : "Participate"}
      </Button>
      {joined ? (
        <span className="text-[10px] uppercase tracking-widest text-emerald-300">Saved to My Events</span>
      ) : null}
    </div>
  );
}
