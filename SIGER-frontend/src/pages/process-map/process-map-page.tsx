import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBreadcrumb } from '@/context/BreadcrumbContext';
import {
  CROP_STYLE,
  OVERLAY_STYLES,
  PROCESS_AREAS,
  SVG_VIEWBOX,
  type ProcessArea,
} from './process-map.constants';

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
    <section className="mx-auto w-full space-y-4">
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
        <CardContent className="p-0 overflow-hidden">
          <div className="relative w-full select-none">
            <img
              src="/mapa-de-procesos.svg"
              alt="Mapa de procesos organizacional"
              className="block w-full h-auto pointer-events-none origin-top"
              draggable={false}
              style={CROP_STYLE}
            />
            <svg
              className="absolute inset-0 w-full h-full origin-top"
              viewBox={SVG_VIEWBOX}
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
              style={CROP_STYLE}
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
