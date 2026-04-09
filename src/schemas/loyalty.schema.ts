import { z } from "zod";

export const LOYALTY_LEVELS = ["BRONZE", "SILVER", "GOLD", "PLATINUM"] as const;

export const loyaltyFormSchema = z.object({
  userId: z.string().min(1, "User id is required"),
  points: z.number().int().min(0),
  level: z.enum(LOYALTY_LEVELS)
});

export type LoyaltyFormValues = z.infer<typeof loyaltyFormSchema>;

export function normalizeLevelForForm(level: string): LoyaltyFormValues["level"] {
  const u = level.trim().toUpperCase();
  if (u === "BRONZE" || u === "SILVER" || u === "GOLD" || u === "PLATINUM") return u;
  return "BRONZE";
}
