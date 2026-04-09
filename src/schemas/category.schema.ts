import { z } from "zod";

export const categoryFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  isActive: z.boolean()
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
