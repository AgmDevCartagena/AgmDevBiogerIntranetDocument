import { useState, useRef, useEffect } from 'react';
import { apiFetch, apiUrl } from '@/lib/api';
import { Search } from 'lucide-react';
import type { Document } from '@/models/Document';

type SearchResult = Document & { process?: { name: string; slug: string } };

export function ProcessDocumentSearch({
  processId,
  excludeIds = [],
}: {
  processId: string;
  excludeIds?: string[];
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!query.trim()) return;

    timerRef.current = setTimeout(() => {
      const params = new URLSearchParams({
        q: query.trim(),
        processId,
      });
      apiFetch<SearchResult[]>(`/documents/search?${params}`)
        .then((data) => {
          const excluded = new Set(excludeIds);
          const filtered = data.filter((d) => !excluded.has(d.id));
          setResults(filtered);
          setOpen(true);
        })
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 400);

    return () => clearTimeout(timerRef.current);
  }, [query, processId]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleSelect(doc: SearchResult) {
    setOpen(false);
    setQuery('');
    window.open(apiUrl(`/documents/${doc.id}/download`), '_blank', 'noopener');
  }

  function handleQueryChange(value: string) {
    setQuery(value);
    clearTimeout(timerRef.current);
    if (!value.trim()) {
      setResults([]);
      setOpen(false);
      setLoading(false);
      return;
    }
    setLoading(true);
  }

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="relative">
        <Search
          size={16}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Buscar en este proceso..."
          className="h-9 w-full rounded-md border bg-background pl-8 pr-3 text-sm outline-none focus:ring-1 focus:ring-ring transition-colors"
        />
      </div>

      {open && (
        <div className="absolute top-full left-0 z-50 mt-1 w-full rounded-md border bg-popover shadow-lg">
          {loading ? (
            <div className="px-4 py-3 text-sm text-muted-foreground">
              Buscando...
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-3 text-sm text-muted-foreground">
              No se encontraron documentos.
            </div>
          ) : (
            <ul className="max-h-72 overflow-y-auto py-1">
              {results.map((doc) => (
                <li key={doc.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(doc)}
                    className="flex w-full flex-col gap-0.5 px-4 py-2 text-left text-sm hover:bg-accent transition-colors"
                  >
                    <span className="font-medium">{doc.name}</span>
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-mono">{doc.code}</span>
                      <span>·</span>
                      <span>v{doc.version}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
