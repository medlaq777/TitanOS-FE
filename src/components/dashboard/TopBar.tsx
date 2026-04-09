"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBars } from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "@/contexts/AuthContext";
import { useSyncExternalStore } from "react";
import type { User } from "@/features/auth/auth.types";
import { publicMediaSrc } from "@/lib/media-url";
import { getStoredProfileAvatar } from "@/utils/profile-avatar-storage";

function resolveUserAvatarSrc(user: User): string | null {
  const raw = user.avatar?.trim() || user.avatarUrl?.trim();
  if (raw) {
    const via = publicMediaSrc(raw);
    return via ?? raw;
  }
  return getStoredProfileAvatar(user.id);
}

function userInitials(user: User): string {
  const f = user.firstName?.trim().charAt(0);
  const l = user.lastName?.trim().charAt(0);
  if (f && l) return `${f}${l}`.toUpperCase();
  if (f) return f.toUpperCase();
  const e = user.email?.trim().charAt(0);
  return e ? e.toUpperCase() : "?";
}


const ROLE_STYLES: Record<string, string> = {
  ADMIN: "text-primary   bg-primary/10   border-primary/20",
  COACH: "text-tertiary  bg-tertiary/10  border-tertiary/20",
  PLAYER: "text-secondary bg-secondary/10 border-secondary/20",
  MEDICAL: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
  FAN: "text-amber-400 bg-amber-400/10 border-amber-400/20",
  USER: "text-neutral-300 bg-neutral-300/10 border-neutral-300/20"
};

interface TopBarProps {
  onMenuClick: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const { auth } = useAuth();
  const { user } = auth;
  const isMounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const hydratedUser = isMounted ? user : null;

  const roleStyle = hydratedUser?.role ? ROLE_STYLES[hydratedUser.role] ?? ROLE_STYLES.USER : "";
  const displayName = hydratedUser ?
  hydratedUser.firstName ?? hydratedUser.email.split("@")[0] :
  "Agent";

  const avatarSrc = hydratedUser ? resolveUserAvatarSrc(hydratedUser) : null;
  const initials = hydratedUser ? userInitials(hydratedUser) : "";

  return (
    <header className="h-16 border-b border-outline-variant/30 bg-surface-container-low/70 glass-panel flex items-center px-4 lg:px-8 z-10 justify-between flex-shrink-0">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <button
          className="lg:hidden text-neutral-400 hover:text-white"
          onClick={onMenuClick}
          aria-label="Open menu">
          
          <FontAwesomeIcon icon={faBars} className="w-5 h-5" />
        </button>

        {hydratedUser && (
          <div className="flex min-w-0 items-center gap-2">
            <span className="max-w-[220px] truncate text-sm font-medium tracking-wide text-neutral-200">
              {displayName}
            </span>
            <span
              className={`font-headline shrink-0 rounded-md border px-2 py-1 text-[10px] tracking-[0.18em] uppercase ${roleStyle}`}>
              {hydratedUser.role}
            </span>
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center">
        <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-outline-variant/50 bg-surface-container">
          {avatarSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarSrc} alt="" className="h-full w-full object-cover" width={32} height={32} />
          ) : (
            <span className="font-headline text-[10px] font-black uppercase tracking-tight text-neutral-400">
              {hydratedUser ? initials : "—"}
            </span>
          )}
        </div>
      </div>
    </header>);

}
