import api, { unwrapApiData } from "@/services/api";

export type StorageUploadResult = {
  url: string;
  objectName: string;
};





export async function uploadFileToStorage(file: File, folder?: string): Promise<StorageUploadResult> {
  const formData = new FormData();
  formData.append("file", file);
  if (folder?.trim()) {
    formData.append("folder", folder.trim());
  }
  const response = await api.post("/storage/upload", formData);
  return unwrapApiData<StorageUploadResult>(response);
}
