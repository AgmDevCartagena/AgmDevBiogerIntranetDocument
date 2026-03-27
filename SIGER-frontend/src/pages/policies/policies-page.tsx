import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBreadcrumb } from '@/context/BreadcrumbContext';
import DocumentsTable from '@/documents/documents-table';
import { useEffect } from 'react';

function PoliciesPage() {
  const { setBreadcrumbs } = useBreadcrumb();

  useEffect(() => {
    setBreadcrumbs([['Política Integral', '/pages/policies']]);
  }, [setBreadcrumbs]);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-4">
      <Card className="border-border/70 bg-card">
        <CardHeader>
          <CardTitle className="text-2xl md:text-3xl">
            Política Integral
          </CardTitle>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="text-center h-[65vh] max-h-[65vh] text-muted-foreground">
          <DocumentsTable />
        </CardContent>
      </Card>
    </section>
  );
}

export default PoliciesPage;
