
export type LoyaltyStatus = "ACTIVE" | "EXPIRED" | "CANCELLED" | "PENDING";

export interface LoyaltyRecord {
  _id: string;
  userId: string;

  level: string;
  points: number;

  rewards: unknown[];
  lastActivity?: string;
  createdAt?: string;
  updatedAt?: string;

  planName?: string;
  status?: LoyaltyStatus;
  startsAt?: string;
  endsAt?: string;
}
