import { notFound } from "next/navigation";
import Link from "next/link";
import { documents } from "@/data/documents";

interface Props {
  params: Promise<{ id: string }>;
}

const typeIcons: Record<string, string> = {
  PDF: "📄",
  WORD: "📝",
  EXCEL: "📊",
  POWERPOINT: "📋",
  IMAGE: "🖼️",
};

const typeColors: Record<string, string> = {
  PDF: "bg-red-100 text-red-700",
  WORD: "bg-blue-100 text-blue-700",
  EXCEL: "bg-green-100 text-green-700",
  POWERPOINT: "bg-orange-100 text-orange-700",
  IMAGE: "bg-purple-100 text-purple-700",
};

export default async function DocumentPage({ params }: Props) {
  const { id } = await params;
  const document = documents.find((d) => d.id === id);

  if (!document) {
    notFound();
  }

  const relatedDocuments = documents
    .filter((d) => d.category === document.category && d.id !== document.id)
    .slice(0, 3);

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <Link href="/" className="hover:text-blue-600">Inicio</Link>
        <span>/</span>
        <Link
          href={`/categories?cat=${encodeURIComponent(document.category)}`}
          className="hover:text-blue-600"
        >
          {document.category}
        </Link>
        <span>/</span>
        <span className="text-gray-800 font-medium truncate max-w-xs">{document.title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2">
          {/* Document header */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-5">
            <div className="flex items-start gap-4 mb-4">
              <div className="text-4xl">{typeIcons[document.type]}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-xs font-semibold px-2 py-1 rounded-full ${typeColors[document.type]}`}>
                    {document.type}
                  </span>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                    v{document.version}
                  </span>
                </div>
                <h1 className="text-xl font-bold text-gray-900 leading-tight">
                  {document.title}
                </h1>
              </div>
            </div>

            <p className="text-gray-600 text-sm leading-relaxed mb-4">
              {document.description}
            </p>

            <div className="flex flex-wrap gap-2 mb-4">
              {document.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full border border-blue-100"
                >
                  #{tag}
                </span>
              ))}
            </div>

            {/* Download/View button */}
            {document.url ? (
              <a
                href={document.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-800 transition-colors"
              >
                <span>⬇️</span> Descargar / Ver documento
              </a>
            ) : (
              <div className="bg-gray-50 border border-dashed border-gray-300 rounded-lg px-5 py-4 text-sm text-gray-500 text-center">
                Este documento no tiene archivo adjunto disponible en línea.
              </div>
            )}
          </div>

          {/* PDF Viewer */}
          {document.type === "PDF" && document.url && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <h2 className="text-base font-semibold text-gray-800 mb-3">Vista Previa</h2>
              <div className="rounded-lg overflow-hidden border border-gray-200">
                <iframe
                  src={document.url}
                  className="w-full"
                  style={{ height: "600px" }}
                  title={document.title}
                />
              </div>
            </div>
          )}

          {/* Non-PDF viewer message */}
          {document.type !== "PDF" && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 text-center">
              <div className="text-5xl mb-3">{typeIcons[document.type]}</div>
              <h2 className="text-base font-semibold text-gray-800 mb-2">
                Vista previa no disponible
              </h2>
              <p className="text-sm text-gray-500">
                Los archivos {document.type} no tienen vista previa en línea. Descarga el archivo para verlo.
              </p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="flex flex-col gap-5">
          {/* Document info */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h2 className="text-sm font-semibold text-gray-800 mb-4 uppercase tracking-wide">
              Información del Documento
            </h2>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Categoría</p>
                <p className="text-sm text-gray-700 font-medium">
                  <Link
                    href={`/categories?cat=${encodeURIComponent(document.category)}`}
                    className="text-blue-600 hover:underline"
                  >
                    {document.category}
                  </Link>
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Autor</p>
                <p className="text-sm text-gray-700">{document.author}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Tamaño</p>
                <p className="text-sm text-gray-700">{document.size}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Versión</p>
                <p className="text-sm text-gray-700">v{document.version}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Creado</p>
                <p className="text-sm text-gray-700">
                  {new Date(document.createdAt).toLocaleDateString("es-ES", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Última actualización</p>
                <p className="text-sm text-gray-700">
                  {new Date(document.updatedAt).toLocaleDateString("es-ES", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
            </div>
          </div>

          {/* Related documents */}
          {relatedDocuments.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <h2 className="text-sm font-semibold text-gray-800 mb-4 uppercase tracking-wide">
                Documentos Relacionados
              </h2>
              <div className="space-y-3">
                {relatedDocuments.map((related) => (
                  <Link
                    key={related.id}
                    href={`/documents/${related.id}`}
                    className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors group"
                  >
                    <span className="text-xl mt-0.5">{typeIcons[related.type]}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-800 group-hover:text-blue-700 line-clamp-2 leading-tight">
                        {related.title}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">{related.size}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export async function generateStaticParams() {
  return documents.map((doc) => ({ id: doc.id }));
}
