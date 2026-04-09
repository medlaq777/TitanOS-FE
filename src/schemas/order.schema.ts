import { z } from "zod";

export const ORDER_STATUSES = ["PENDING", "PAID", "SHIPPED", "CANCELLED"] as const;

export const orderFormSchema = z.object({
  userId: z.string().min(1),
  status: z.enum(ORDER_STATUSES),
  totalCents: z.string().min(1),
  currency: z.string().max(8).optional()
});

export type OrderFormValues = z.infer<typeof orderFormSchema>;
