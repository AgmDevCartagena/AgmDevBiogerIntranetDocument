import type { Document } from './Document';

export type Process = {
  id: string;
  slug: string;
  name: string;
  objective: Document | null;
  characterization: Document | null;
  scope: Document | null;
  policy: Document | null;
  documents: Document[];
};
