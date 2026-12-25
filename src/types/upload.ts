export interface UploadedFileMeta {
  url: string;
  path: string;
  provider: "local" | "cloudinary" | string;
  original_name: string;
  mime_type: string | null;
  size: number;
}

export interface MultipleUploadResult {
  urls: string[];
  files: UploadedFileMeta[];
}
