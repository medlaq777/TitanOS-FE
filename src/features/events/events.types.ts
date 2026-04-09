export type EventStatus = "SCHEDULED" | "LIVE" | "ENDED" | "CANCELLED";

export interface TitanEvent {
  _id: string;

  title: string;
  description?: string;

  venue?: string;

  startsAt: string;
  endsAt?: string;

  status: EventStatus;

  capacity?: number;
  userId?: string;
  createdAt?: string;
  updatedAt?: string;

  /** When the API returns a cover image path or URL. */
  imageUrl?: string;
}
