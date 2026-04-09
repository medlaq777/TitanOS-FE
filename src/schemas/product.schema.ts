import { z } from "zod";

export const productFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  priceCents: z.string().min(1, "Price is required"),
  currency: z.string().max(8).optional(),
  categoryId: z.string().optional(),
  stock: z.string().optional(),
  isPublished: z.boolean().optional()
});

export type ProductFormValues = z.infer<typeof productFormSchema>;
