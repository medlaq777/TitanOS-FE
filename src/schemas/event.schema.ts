import { z } from "zod";

export const EVENT_STATUSES = ["SCHEDULED", "LIVE", "ENDED", "CANCELLED"] as const;

export const eventFormSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  venue: z.string().optional(),
  imageUrl: z.string().optional(),
  startsAt: z.string().min(1),
  endsAt: z.string().optional(),
  status: z.enum(EVENT_STATUSES),
  capacity: z.string().optional()
});

export type EventFormValues = z.infer<typeof eventFormSchema>;
