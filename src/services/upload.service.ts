import { apiRequest } from "@/lib/api-client";
import type { MultipleUploadResult, UploadedFileMeta } from "@/types/upload";

export const uploadService = {
  async uploadSingle(
    file: File,
    folder = "uploads"
  ): Promise<{ file: UploadedFileMeta; message: string }> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);

    const res = await apiRequest<UploadedFileMeta>("/uploads/single", {
      method: "POST",
      body: formData,
    });
    return { file: res.data, message: res.message };
  },

  async uploadMultiple(
    files: File[],
    folder = "uploads"
  ): Promise<{ result: MultipleUploadResult; message: string }> {
    const formData = new FormData();
    files.forEach((f) => formData.append("files[]", f));
    formData.append("folder", folder);

    const res = await apiRequest<MultipleUploadResult>("/uploads/multiple", {
      method: "POST",
      body: formData,
    });
    return { result: res.data, message: res.message };
  },
};
