# Bioger Intranet - Gestión Documental

Sistema intranet para la visualización y gestión de documentos empresariales.

## Características

- 📂 **Exploración por categorías** – Navega documentos organizados por departamento (RRHH, Finanzas, Operaciones, Legal, TI, Calidad, Comercial)
- 🔍 **Búsqueda avanzada** – Busca por título, descripción, etiquetas o autor con filtros por categoría y tipo
- 📄 **Visor de documentos** – Vista previa integrada para PDFs con metadatos completos
- 🗂️ **Múltiples tipos** – Soporte para PDF, Word, Excel, PowerPoint e imágenes
- 📱 **Diseño responsivo** – Funciona en escritorio, tablet y móvil

## Tecnologías

- [Next.js 16](https://nextjs.org/) – Framework React con App Router
- [TypeScript](https://www.typescriptlang.org/) – Tipado estático
- [Tailwind CSS](https://tailwindcss.com/) – Estilos utilitarios

## Instalación

```bash
# Clonar el repositorio
git clone https://github.com/AgmDevCartagena/AgmDevBiogerIntranetDocument.git
cd AgmDevBiogerIntranetDocument

# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000) en el navegador.

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Compila para producción |
| `npm run start` | Inicia el servidor de producción |
| `npm run lint` | Ejecuta el linter |

## Estructura del Proyecto

```
src/
├── app/
│   ├── page.tsx              # Dashboard principal
│   ├── categories/page.tsx   # Explorador de categorías
│   ├── documents/[id]/       # Visor de documento individual
│   └── search/page.tsx       # Búsqueda de documentos
├── components/
│   ├── Navbar.tsx            # Barra de navegación
│   ├── DocumentCard.tsx      # Tarjeta de documento
│   └── CategoryCard.tsx      # Tarjeta de categoría
├── data/
│   └── documents.ts          # Datos de documentos y categorías
└── types/
    └── index.ts              # Tipos TypeScript
```
