import { useEffect, useState, useRef } from 'react';
import { apiFetch } from '@/lib/api';
import type { Document } from '@/models/Document';
import DocumentsTable from './documents-table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  function handleChange(value: string) {
    setQuery(value);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setDebouncedQuery(value), 350);
    setLoading(true);
  }

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedQuery) params.set('q', debouncedQuery);

    apiFetch<Document[]>(`/documents/search?${params}`)
      .then(setDocuments)
      .catch(() => setDocuments([]))
      .finally(() => setLoading(false));
  }, [debouncedQuery]);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-4">
      <Card className="border-border/70 bg-card">
        <CardHeader>
          <CardTitle className="text-2xl md:text-3xl">Documentos</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Buscar por nombre de proceso, código o nombre de documento..."
            value={query}
            onChange={(e) => handleChange(e.target.value)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <DocumentsTable data={documents} />
          )}
        </CardContent>
      </Card>
    </section>
  );
}
