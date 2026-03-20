import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBreadcrumb } from '@/context/BreadcrumbContext';

interface ProcessArea {
  slug: string;
  label: string;
  type: 'strategic' | 'misional' | 'support';
  shape: 'path' | 'polygon';
  coords: { d?: string; points?: string };
}

const PROCESS_AREAS: ProcessArea[] = [
  // Proceso Estratégico — dome covering the full orange arc area (sweep=1 → upward)
  {
    slug: 'direccionamiento-estrategico-y-mejora-continua',
    label: 'Direccionamiento Estratégico y Mejora Continua',
    type: 'strategic',
    shape: 'path',
    coords: { d: 'M229.2 193.67 A193.5 162 0 0 1 616.22 193.12 Z' },
  },
  // Procesos Misionales — chevron arrows (exact from clippath-41/38/35)
  {
    slug: 'gestion-comercial',
    label: 'Gestión Comercial',
    type: 'misional',
    shape: 'polygon',
    coords: {
      points:
        '284.45,233.16 362.07,232.91 382.73,213.63 359.98,192.63 284.45,192.63 301.35,212.89',
    },
  },
  {
    slug: 'gestion-de-operaciones',
    label: 'Gestión de Operaciones',
    type: 'misional',
    shape: 'polygon',
    coords: {
      points:
        '373.69,233.16 451.31,232.91 471.97,213.63 449.22,192.63 373.69,192.63 390.59,212.89',
    },
  },
  {
    slug: 'disposicion-final',
    label: 'Disposición Final',
    type: 'misional',
    shape: 'polygon',
    coords: {
      points:
        '462.93,233.16 540.55,232.91 561.21,213.63 538.46,192.63 462.93,192.63 479.83,212.89',
    },
  },
  // Procesos de Apoyo — exact wedge shapes from SVG clipPaths (50/52/51/54)
  {
    slug: 'gestion-administrativa-y-financiera',
    label: 'Gestión Administrativa y Financiera',
    type: 'support',
    shape: 'path',
    coords: {
      d: 'm414.7 244.33-113.49 1.29s1.63 18.64 11.32 38.62c9.68 19.98 26.77 35.64 26.77 35.64l2.08-1.98z',
    },
  },
  {
    slug: 'gestion-del-talento-humano',
    label: 'Gestión del Talento Humano',
    type: 'support',
    shape: 'path',
    coords: {
      d: 'm419.73 245.63-77.22 77.31s14.07 13.42 38.61 21.98c24.55 8.56 38.61 6.25 38.61 6.25z',
    },
  },
  {
    slug: 'gestion-de-compras-y-mantenimiento',
    label: 'Gestión de Compras y Mantenimiento',
    type: 'support',
    shape: 'path',
    coords: {
      d: 'm426.69 245.5 77.22 77.31s-14.07 13.42-38.61 21.98c-24.55 8.56-38.61 6.25-38.61 6.25z',
    },
  },
  {
    slug: 'gestion-de-logistica-y-de-apoyo',
    label: 'Gestión de Logística y de Apoyo',
    type: 'support',
    shape: 'path',
    coords: {
      d: 'm429.75 244.33 113.49 1.29s-1.63 18.64-11.32 38.62c-9.68 19.98-26.77 35.64-26.77 35.64l-2.08-1.98z',
    },
  },
];

const OVERLAY_STYLES = `
  .process-overlay {
    fill: transparent;
    stroke: transparent;
    stroke-width: 2;
    cursor: pointer;
    pointer-events: all;
    transition: fill 0.25s ease, stroke 0.25s ease, filter 0.25s ease;
    outline: none;
  }
  .process-overlay:hover,
  .process-overlay:focus-visible {
    stroke-width: 2.5;
  }
  .process-overlay--strategic:hover,
  .process-overlay--strategic:focus-visible {
    fill: rgba(243, 190, 130, 0.28);
    stroke: rgba(222, 104, 28, 0.6);
    filter: drop-shadow(0 0 8px rgba(222, 104, 28, 0.35));
  }
  .process-overlay--misional:hover,
  .process-overlay--misional:focus-visible {
    fill: rgba(100, 149, 237, 0.28);
    stroke: rgba(65, 105, 225, 0.6);
    filter: drop-shadow(0 0 8px rgba(65, 105, 225, 0.35));
  }
  .process-overlay--support:hover,
  .process-overlay--support:focus-visible {
    fill: rgba(169, 201, 61, 0.28);
    stroke: rgba(134, 166, 30, 0.6);
    filter: drop-shadow(0 0 8px rgba(134, 166, 30, 0.35));
  }
`;

function renderShape(area: ProcessArea, onClick: () => void) {
  const common = {
    className: `process-overlay process-overlay--${area.type}`,
    onClick,
    role: 'link' as const,
    tabIndex: 0,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick();
      }
    },
  };

  switch (area.shape) {
    case 'path':
      return (
        <path key={area.slug} d={area.coords.d as string} {...common}>
          <title>{area.label}</title>
        </path>
      );
    case 'polygon':
      return (
        <polygon
          key={area.slug}
          points={area.coords.points as string}
          {...common}
        >
          <title>{area.label}</title>
        </polygon>
      );
  }
}

function ProcessMapPage() {
  const { setBreadcrumbs } = useBreadcrumb();
  const navigate = useNavigate();

  useEffect(() => {
    setBreadcrumbs([['Mapa de Procesos', '/pages/process-map']]);
  }, [setBreadcrumbs]);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-4">
      <Card className="border-border/70 bg-card">
        <CardHeader>
          <CardTitle className="text-2xl md:text-3xl">
            Mapa de Procesos
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Haz clic en un proceso para ver sus documentos asociados.
          </p>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="p-2 sm:p-4">
          <div className="relative w-full select-none">
            <img
              src="/mapa-de-procesos.svg"
              alt="Mapa de procesos organizacional"
              className="block w-full h-auto"
              draggable={false}
            />
            <svg
              className="absolute inset-0 w-full h-full"
              viewBox="0 0 850.39 480.49"
              preserveAspectRatio="xMidYMid meet"
              style={{ pointerEvents: 'none' }}
              aria-hidden="true"
            >
              <defs>
                <style>{OVERLAY_STYLES}</style>
              </defs>
              {PROCESS_AREAS.map((area) =>
                renderShape(area, () => navigate(`/processes/${area.slug}`)),
              )}
            </svg>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

export default ProcessMapPage;
