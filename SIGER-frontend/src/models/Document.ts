export type Document = {
  id: string;
  code: string;
  name: string;
  version: string;
  publishedAt: string;
  fileName: string;
  fileMimeType: string;
  fileSizeBytes: number;
  process?: { name: string; slug: string };
};
