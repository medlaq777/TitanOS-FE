import { z } from "zod";

export const orderItemFormSchema = z.object({
  orderId: z.string().min(1),
  productId: z.string().min(1),
  quantity: z.string().min(1, "Quantity is required"),
  unitPriceCents: z.string().min(1, "Unit price is required")
});

export type OrderItemFormValues = z.infer<typeof orderItemFormSchema>;
