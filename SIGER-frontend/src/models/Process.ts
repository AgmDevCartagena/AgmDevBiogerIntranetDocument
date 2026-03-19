import type { Document } from './Document';

export type Process = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  documents: Document[];
};
