"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { documents } from "@/data/documents";
import { Document, DocumentCategory, DocumentType } from "@/types";
import DocumentCard from "@/components/DocumentCard";

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState<string>(
    searchParams.get("category") || ""
  );
  const [selectedType, setSelectedType] = useState<string>(
    searchParams.get("type") || ""
  );

  const categories: DocumentCategory[] = [
    "Recursos Humanos",
    "Finanzas",
    "Operaciones",
    "Legal",
    "Tecnología",
    "Calidad",
    "Comercial",
  ];

  const types: DocumentType[] = ["PDF", "WORD", "EXCEL", "POWERPOINT", "IMAGE"];

  const filteredDocuments: Document[] = documents.filter((doc) => {
    const matchesQuery =
      !query ||
      doc.title.toLowerCase().includes(query.toLowerCase()) ||
      doc.description.toLowerCase().includes(query.toLowerCase()) ||
      doc.tags.some((tag) => tag.toLowerCase().includes(query.toLowerCase())) ||
      doc.author.toLowerCase().includes(query.toLowerCase());

    const matchesCategory = !selectedCategory || doc.category === selectedCategory;
    const matchesType = !selectedType || doc.type === selectedType;

    return matchesQuery && matchesCategory && matchesType;
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (selectedCategory) params.set("category", selectedCategory);
    if (selectedType) params.set("type", selectedType);
    router.push(`/search?${params.toString()}`);
  };

  const handleClear = () => {
    setQuery("");
    setSelectedCategory("");
    setSelectedType("");
    router.push("/search");
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Buscar Documentos</h1>
        <p className="text-gray-500 text-sm">
          Encuentra documentos por título, descripción, etiquetas o autor.
        </p>
      </div>

      {/* Search form */}
      <form onSubmit={handleSearch} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-6">
        <div className="flex gap-3 mb-4">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar documentos..."
            className="flex-1 border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            type="submit"
            className="bg-blue-700 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-800 transition-colors"
          >
            Buscar
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todas las categorías</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todos los tipos</option>
            {types.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          {(query || selectedCategory || selectedType) && (
            <button
              type="button"
              onClick={handleClear}
              className="text-sm text-gray-500 hover:text-red-600 px-3 py-2 rounded-lg border border-gray-200 hover:border-red-200 transition-colors"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </form>

      {/* Results */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-600">
          <span className="font-semibold text-gray-900">{filteredDocuments.length}</span>{" "}
          {filteredDocuments.length === 1 ? "documento encontrado" : "documentos encontrados"}
        </p>
      </div>

      {filteredDocuments.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">🔍</div>
          <p className="text-lg font-medium text-gray-600 mb-1">
            No se encontraron documentos
          </p>
          <p className="text-sm text-gray-400">
            Intenta con otros términos de búsqueda o elimina algunos filtros.
          </p>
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

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="text-center py-16 text-gray-400">Cargando...</div>}>
      <SearchContent />
    </Suspense>
  );
}
