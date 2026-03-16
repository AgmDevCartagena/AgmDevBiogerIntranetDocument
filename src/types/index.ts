export type DocumentCategory =
  | "Recursos Humanos"
  | "Finanzas"
  | "Operaciones"
  | "Legal"
  | "Tecnología"
  | "Calidad"
  | "Comercial";

export type DocumentType = "PDF" | "WORD" | "EXCEL" | "POWERPOINT" | "IMAGE";

export interface Document {
  id: string;
  title: string;
  description: string;
  category: DocumentCategory;
  type: DocumentType;
  author: string;
  createdAt: string;
  updatedAt: string;
  size: string;
  url?: string;
  tags: string[];
  version: string;
}

export interface Category {
  id: string;
  name: DocumentCategory;
  description: string;
  icon: string;
  documentCount: number;
  color: string;
}
