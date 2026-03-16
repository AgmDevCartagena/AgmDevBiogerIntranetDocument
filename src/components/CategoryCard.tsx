import Link from "next/link";
import { Category } from "@/types";

interface CategoryCardProps {
  category: Category;
}

const colorMap: Record<string, { bg: string; border: string; badge: string }> = {
  blue: {
    bg: "bg-blue-50 hover:bg-blue-100",
    border: "border-blue-200",
    badge: "bg-blue-100 text-blue-700",
  },
  green: {
    bg: "bg-green-50 hover:bg-green-100",
    border: "border-green-200",
    badge: "bg-green-100 text-green-700",
  },
  orange: {
    bg: "bg-orange-50 hover:bg-orange-100",
    border: "border-orange-200",
    badge: "bg-orange-100 text-orange-700",
  },
  red: {
    bg: "bg-red-50 hover:bg-red-100",
    border: "border-red-200",
    badge: "bg-red-100 text-red-700",
  },
  purple: {
    bg: "bg-purple-50 hover:bg-purple-100",
    border: "border-purple-200",
    badge: "bg-purple-100 text-purple-700",
  },
  teal: {
    bg: "bg-teal-50 hover:bg-teal-100",
    border: "border-teal-200",
    badge: "bg-teal-100 text-teal-700",
  },
  yellow: {
    bg: "bg-yellow-50 hover:bg-yellow-100",
    border: "border-yellow-200",
    badge: "bg-yellow-100 text-yellow-700",
  },
};

export default function CategoryCard({ category }: CategoryCardProps) {
  const colors = colorMap[category.color] || colorMap.blue;

  return (
    <Link href={`/categories?cat=${encodeURIComponent(category.name)}`}>
      <div
        className={`rounded-xl border p-5 cursor-pointer transition-all hover:shadow-md ${colors.bg} ${colors.border}`}
      >
        <div className="flex items-start justify-between mb-3">
          <span className="text-3xl">{category.icon}</span>
          <span className={`text-xs font-bold px-2 py-1 rounded-full ${colors.badge}`}>
            {category.documentCount} docs
          </span>
        </div>
        <h3 className="font-semibold text-gray-800 text-sm mb-1">{category.name}</h3>
        <p className="text-xs text-gray-500 leading-relaxed">{category.description}</p>
      </div>
    </Link>
  );
}
