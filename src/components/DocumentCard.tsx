import Link from "next/link";
import { Document } from "@/types";

interface DocumentCardProps {
  document: Document;
}

const typeColors: Record<string, string> = {
  PDF: "bg-red-100 text-red-700",
  WORD: "bg-blue-100 text-blue-700",
  EXCEL: "bg-green-100 text-green-700",
  POWERPOINT: "bg-orange-100 text-orange-700",
  IMAGE: "bg-purple-100 text-purple-700",
};

const typeIcons: Record<string, string> = {
  PDF: "📄",
  WORD: "📝",
  EXCEL: "📊",
  POWERPOINT: "📋",
  IMAGE: "🖼️",
};

export default function DocumentCard({ document }: DocumentCardProps) {
  return (
    <Link href={`/documents/${document.id}`}>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md hover:border-blue-200 transition-all cursor-pointer group h-full flex flex-col">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="text-3xl">{typeIcons[document.type]}</div>
          <span
            className={`text-xs font-semibold px-2 py-1 rounded-full ${typeColors[document.type]}`}
          >
            {document.type}
          </span>
        </div>

        <h3 className="font-semibold text-gray-800 text-sm leading-tight mb-2 group-hover:text-blue-700 transition-colors flex-grow">
          {document.title}
        </h3>

        <p className="text-xs text-gray-500 line-clamp-2 mb-3 leading-relaxed">
          {document.description}
        </p>

        <div className="mt-auto">
          <div className="flex flex-wrap gap-1 mb-3">
            {document.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs text-gray-400 pt-2 border-t border-gray-50">
            <span>{document.author}</span>
            <span>{document.size}</span>
          </div>

          <div className="flex items-center justify-between text-xs text-gray-400 mt-1">
            <span>v{document.version}</span>
            <span>{new Date(document.updatedAt).toLocaleDateString("es-ES")}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
