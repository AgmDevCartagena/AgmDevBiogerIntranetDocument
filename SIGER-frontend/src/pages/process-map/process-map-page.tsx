import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Card, CardContent } from '@/components/ui/card';
import { useBreadcrumb } from '@/context/BreadcrumbContext';
import { cn } from '@/lib/utils';
import { ProcessMapGraphic } from './process-map-graphic';
import {
  PROCESS_AREAS,
  SVG_VIEWBOX,
  type ProcessArea,
} from './process-map.constants';

const HOVER_STYLES: Record<ProcessArea['type'], string> = {
  strategic:
    'hover:fill-white/15 hover:stroke-secondary focus-visible:fill-white/15 focus-visible:stroke-secondary',
  misional:
    'hover:fill-white/15 hover:stroke-primary focus-visible:fill-white/15 focus-visible:stroke-primary',
  support:
    'hover:fill-primary/10 hover:stroke-primary focus-visible:fill-primary/10 focus-visible:stroke-primary',
};

function ProcessMapPage() {
  const { setBreadcrumbs } = useBreadcrumb();
  const navigate = useNavigate();

  useEffect(() => {
    setBreadcrumbs([['Mapa de Procesos', '/pages/process-map']]);
  }, [setBreadcrumbs]);

  return (
    <section className="mx-auto w-full max-w-7xl">
      <Card className="py-0">
        <CardContent className="overflow-x-auto p-2 md:p-4">
          <svg
            viewBox={SVG_VIEWBOX}
            className="block h-auto w-full min-w-[720px] select-none"
            role="group"
            aria-label="Mapa de procesos de GAN DYNAMIC"
          >
            <ProcessMapGraphic />
            {PROCESS_AREAS.map((area) => {
              const open = () => navigate(`/processes/${area.slug}`);
              return (
                <path
                  key={area.slug}
                  d={area.d}
                  role="link"
                  tabIndex={0}
                  aria-label={area.label}
                  className={cn(
                    'cursor-pointer fill-transparent stroke-transparent stroke-3 outline-none transition-colors duration-200',
                    HOVER_STYLES[area.type],
                  )}
                  onClick={open}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      open();
                    }
                  }}
                >
                  <title>{area.label}</title>
                </path>
              );
            })}
          </svg>
        </CardContent>
      </Card>
    </section>
  );
}

export default ProcessMapPage;
