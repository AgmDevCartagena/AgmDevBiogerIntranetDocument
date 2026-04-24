import { Document } from "./Document";

export type TypeItemProcess = {
  id: string;
  name: string;
  typeItems: Document[];
};

export type Item = {
    id: string;
    title: string;
    slug: string;
    documents?: Document[];
    typeItemProcesses?: TypeItemProcess[];
};