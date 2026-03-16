import Link from "next/link";
import { documents, categories } from "@/data/documents";
import DocumentCard from "@/components/DocumentCard";
import CategoryCard from "@/components/CategoryCard";

export default function Home() {
  const recentDocuments = [...documents]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 6);

  const totalDocuments = documents.length;

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">
          Bienvenido a la Intranet Documental
        </h1>
        <p className="text-gray-500 text-sm">
          Accede, busca y gestiona todos los documentos empresariales en un solo lugar.
        </p>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
          <div className="text-2xl font-bold text-blue-700">{totalDocuments}</div>
          <div className="text-xs text-gray-500 mt-1">Documentos</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
          <div className="text-2xl font-bold text-green-700">{categories.length}</div>
          <div className="text-xs text-gray-500 mt-1">Categorías</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
          <div className="text-2xl font-bold text-orange-600">
            {documents.filter((d) => d.type === "PDF").length}
          </div>
          <div className="text-xs text-gray-500 mt-1">PDFs</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
          <div className="text-2xl font-bold text-purple-700">
            {new Set(documents.map((d) => d.author)).size}
          </div>
          <div className="text-xs text-gray-500 mt-1">Autores</div>
        </div>
      </div>

      {/* Quick search banner */}
      <div className="bg-gradient-to-r from-blue-700 to-blue-900 rounded-2xl p-6 mb-8 text-white">
        <h2 className="text-lg font-semibold mb-1">¿Buscas un documento?</h2>
        <p className="text-blue-200 text-sm mb-4">
          Usa el buscador para encontrar documentos por título, categoría o etiqueta.
        </p>
        <Link
          href="/search"
          className="inline-block bg-white text-blue-800 text-sm font-semibold px-5 py-2 rounded-lg hover:bg-blue-50 transition-colors"
        >
          Ir al buscador →
        </Link>
      </div>

      {/* Categories */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-800">Categorías</h2>
          <Link href="/categories" className="text-sm text-blue-600 hover:text-blue-800">
            Ver todas →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {categories.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>
      </div>

      {/* Recent Documents */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-800">Documentos Recientes</h2>
          <Link href="/search" className="text-sm text-blue-600 hover:text-blue-800">
            Ver todos →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {recentDocuments.map((doc) => (
            <DocumentCard key={doc.id} document={doc} />
          ))}
        </div>
      </div>
    </div>
  );
}
