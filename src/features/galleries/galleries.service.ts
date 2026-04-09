import api, { unwrapApiData } from "@/services/api";
import { coerceArray } from "@/lib/coerce-api";
import { Gallery } from "./galleries.types";
import { normalizeGallery } from "./galleries.normalize";

export type GalleryCreatePayload = {
  matchId: string;
  title: string;
  mediaType: string;
  url: string;
  uploadDate: string;
};

export type GalleryUpdatePayload = Partial<Pick<GalleryCreatePayload, "matchId" | "title" | "mediaType" | "url" | "uploadDate">>;


export function formValuesToApiCreate(values: {
  title: string;
  matchId: string;
  coverImageUrl: string;
  mediaType?: string;
}): GalleryCreatePayload {
  return {
    matchId: values.matchId.trim(),
    title: values.title.trim(),
    mediaType: (values.mediaType?.trim() || "image").slice(0, 120),
    url: values.coverImageUrl.trim(),
    uploadDate: new Date().toISOString()
  };
}

export function formValuesToApiUpdate(values: {
  title: string;
  matchId: string;
  coverImageUrl: string;
  mediaType?: string;
}): GalleryUpdatePayload {
  return {
    matchId: values.matchId.trim(),
    title: values.title.trim(),
    mediaType: (values.mediaType?.trim() || "image").slice(0, 120),
    url: values.coverImageUrl.trim()
  };
}

export const galleriesService = {
  list: async (): Promise<Gallery[]> => {
    const response = await api.get("/galleries");
    const raw = unwrapApiData<unknown>(response);
    return coerceArray<unknown>(raw).map(normalizeGallery);
  },

  getById: async (id: string): Promise<Gallery> => {
    const response = await api.get(`/galleries/${id}`);
    return normalizeGallery(unwrapApiData<unknown>(response));
  },

  create: async (data: GalleryCreatePayload): Promise<Gallery> => {
    const response = await api.post("/galleries", data);
    return normalizeGallery(unwrapApiData<unknown>(response));
  },

  update: async (id: string, data: GalleryUpdatePayload): Promise<Gallery> => {
    const response = await api.put(`/galleries/${id}`, data);
    return normalizeGallery(unwrapApiData<unknown>(response));
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/galleries/${id}`);
  }
};
