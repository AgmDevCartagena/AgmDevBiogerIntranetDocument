import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="bg-blue-800 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center">
              <span className="text-blue-800 text-xl font-bold">B</span>
            </div>
            <div>
              <Link href="/" className="text-lg font-bold tracking-wide hover:text-blue-200 transition-colors">
                Bioger Intranet
              </Link>
              <p className="text-xs text-blue-300 -mt-0.5">Gestión Documental</p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-6">
            <Link
              href="/"
              className="text-sm hover:text-blue-200 transition-colors font-medium"
            >
              Inicio
            </Link>
            <Link
              href="/categories"
              className="text-sm hover:text-blue-200 transition-colors font-medium"
            >
              Categorías
            </Link>
            <Link
              href="/search"
              className="text-sm hover:text-blue-200 transition-colors font-medium"
            >
              Buscar
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-sm font-semibold">
              US
            </div>
            <span className="hidden sm:block text-sm text-blue-200">Usuario</span>
          </div>
        </div>
      </div>
    </nav>
  );
}
