"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { documents, categories } from "@/data/documents";
import DocumentCard from "@/components/DocumentCard";
import CategoryCard from "@/components/CategoryCard";

function CategoriesContent() {
  const searchParams = useSearchParams();
  const selectedCategory = searchParams.get("cat");

  const filteredDocuments = selectedCategory
    ? documents.filter((d) => d.category === selectedCategory)
    : [];

  if (selectedCategory) {
    const category = categories.find((c) => c.name === selectedCategory);
    return (
      <div>
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
          <Link href="/" className="hover:text-blue-600">Inicio</Link>
          <span>/</span>
          <Link href="/categories" className="hover:text-blue-600">Categorías</Link>
          <span>/</span>
          <span className="text-gray-800 font-medium">{selectedCategory}</span>
        </div>

        <div className="flex items-center gap-3 mb-6">
          {category && (
            <span className="text-3xl">{category.icon}</span>
          )}
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{selectedCategory}</h1>
            {category && (
              <p className="text-gray-500 text-sm mt-0.5">{category.description}</p>
            )}
          </div>
        </div>

        {filteredDocuments.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <div className="text-5xl mb-4">📂</div>
            <p className="text-lg font-medium">No hay documentos en esta categoría</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDocuments.map((doc) => (
              <DocumentCard key={doc.id} document={doc} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Categorías de Documentos</h1>
        <p className="text-gray-500 text-sm">
          Explora los documentos organizados por área o departamento.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((category) => (
          <div key={category.id} className="flex flex-col gap-4">
            <CategoryCard category={category} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<div className="text-center py-16 text-gray-400">Cargando...</div>}>
      <CategoriesContent />
    </Suspense>
  );
}
