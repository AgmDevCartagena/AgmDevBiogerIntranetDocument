import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBreadcrumb } from '@/context/BreadcrumbContext';
import { Skeleton } from '@/components/ui/skeleton';
import DocumentsTable from '@/documents/documents-table';
import { apiFetch } from '@/lib/api';
import type { Document } from '@/models/Document';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router';

type ProcessDetail = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  documents: Document[];
};

function ProcessPage() {
  const { slug } = useParams<{ slug: string }>();
  const { setBreadcrumbs } = useBreadcrumb();
  const [process, setProcess] = useState<ProcessDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;

    apiFetch<ProcessDetail>(`/processes/${slug}`)
      .then((data) => {
        if (!cancelled) {
          setProcess(data);
          setBreadcrumbs([
            ['Procesos', '/admin/processes'],
            [data.name, `/processes/${slug}`],
          ]);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, setBreadcrumbs]);

  if (loading) {
    return (
      <section className="mx-auto w-full max-w-7xl space-y-4">
        <Card className="border-border/70 bg-card">
          <CardHeader>
            <Skeleton className="h-9 w-64" />
          </CardHeader>
        </Card>
        <Card>
          <CardContent>
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mx-auto w-full max-w-7xl">
        <Card>
          <CardContent>
            <p className="py-8 text-center text-destructive">{error}</p>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-4">
      <Card className="border-border/70 bg-card">
        <CardHeader>
          <CardTitle className="text-2xl md:text-3xl">
            {process?.name}
          </CardTitle>
        </CardHeader>
      </Card>

      <Card>
        <CardContent>
          <DocumentsTable data={process?.documents ?? []} />
        </CardContent>
      </Card>
    </section>
  );
}

export default ProcessPage;
