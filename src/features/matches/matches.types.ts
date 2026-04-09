export type MatchType = "LEAGUE" | "CUP" | "FRIENDLY" | "TOURNAMENT" | "OTHER";

export type MatchLocation = "HOME" | "AWAY" | "NEUTRAL";

export type MatchStatus = "SCHEDULED" | "LIVE" | "FINISHED" | "CANCELLED" | "POSTPONED";

export interface MatchTeamSnippet {
  _id: string;
  name: string;
  shortName?: string;
  logoUrl?: string;
}

export interface Match {
  _id: string;
  teamId?: string;
  team?: MatchTeamSnippet;
  opponentName: string;
  type: MatchType;
  matchLocation: MatchLocation;
  scheduledAt: string;
  matchTime?: string;
  matchSaison?: string;
  matchScore?: number;
  /** When API returns explicit halves (e.g. home vs away). */
  homeScore?: number;
  awayScore?: number;
  /** From API `matchCity` / legacy `city`. */
  city?: string;
  /** From API `matchCountry` / legacy `country`. */
  country?: string;
  /** From API `matchStadium` / legacy `stadium`. */
  stadium?: string;
  /** From API `matchAttendance` / legacy `attendance`. */
  attendance?: number;
  status: MatchStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface MatchesState {
  matches: Match[];
  isLoading: boolean;
  error: string | null;
}
