import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { apiFetch } from '@/lib/api';
import { Search } from 'lucide-react';
import type { Document } from '@/models/Document';

type SearchResult = Document & { process?: { name: string; slug: string } };

export function GlobalSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!query.trim()) return;

    timerRef.current = setTimeout(() => {
      const params = new URLSearchParams({ q: query.trim() });
      apiFetch<SearchResult[]>(`/documents/search?${params}`)
        .then((data) => {
          setResults(data);
          setOpen(true);
        })
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 2000);

    return () => clearTimeout(timerRef.current);
  }, [query]);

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
    if (doc.process?.slug) {
      navigate(`/processes/${doc.process.slug}`);
    }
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
          className="absolute text-white left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Buscar documentos..."
          className="h-8 w-full rounded-md border border-white/30 bg-white/10 pl-8 pr-3 text-sm text-white placeholder:text-white/60 outline-none focus:border-white/60 focus:bg-white/20 transition-colors"
        />
      </div>

      {open && (
        <div className="absolute top-full left-0 z-50 mt-1 w-full max-w-lg rounded-md border bg-popover shadow-lg">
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
                      {doc.process && (
                        <>
                          <span>·</span>
                          <span>{doc.process.name}</span>
                        </>
                      )}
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
