import { z } from "zod";

export const galleryFormSchema = z.object({
  title: z.string().min(1),
  matchId: z.string().min(1, "Choose a match"),
  coverImageUrl: z.string().min(1, "Media URL is required"),
  mediaType: z.enum(["image", "video"])
});

export type GalleryFormValues = z.infer<typeof galleryFormSchema>;
