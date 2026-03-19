import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBreadcrumb } from '@/context/BreadcrumbContext';

function ProcessMapPage() {
  const { setBreadcrumbs } = useBreadcrumb();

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
            Visualiza la estructura organizacional de procesos. Posiciona el
            cursor sobre un proceso para ver sus subprocesos.
          </p>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="  text-center h-[65vh] max-h-[65vh] text-muted-foreground">
          <img
            src="/mapa-procesos.jpg"
            className="w-full h-full object-contain"
          />
        </CardContent>
      </Card>
    </section>
  );
}

export default ProcessMapPage;
