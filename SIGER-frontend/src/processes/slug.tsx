import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBreadcrumb } from '@/context/BreadcrumbContext';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import DocumentsTable from '@/documents/documents-table';
import { apiFetch, apiUrl } from '@/lib/api';
import type { Process } from '@/models/Process';
import type { Document } from '@/models/Document';
import { useEffect, useState } from 'react';
import { useParams, useLocation } from 'react-router';
import { cn } from '@/lib/utils';
import { ProcessDocumentSearch } from '@/components/global-search';
import { ImageCarousel } from '@/components/image-carousel';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  IconTarget,
  IconSearch,
  IconFilter
} from '@tabler/icons-react';

type Tab = string;

const DOCUMENT_ONLY_SLUGS = new Set(['objetivos-del-sig', 'politicas-del-sig']);

export function DocumentViewer({ doc }: { doc: Document | null }) {
  if (!doc) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground">
        No hay documento cargado para esta sección.
      </div>
    );
  }

  const viewUrl = apiUrl(`/docs/documents/${doc.id}/download`);
  const isPdf = doc.fileMimeType === 'application/pdf';
  const isImage = doc.fileMimeType.startsWith('image/');

  if (isPdf) {
    return (
      <iframe
        src={viewUrl}
        title={doc.name}
        className="h-[75vh] w-full rounded-md border"
      />
    );
  }

  if (isImage) {
    return <ImageViewer src={viewUrl} alt={doc.name} />;
  }

  return (
    <div className="flex h-64 items-center justify-center text-muted-foreground">
      Vista previa no disponible para este tipo de archivo.
    </div>
  );
}

function ImageViewer({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="space-y-2">
      <div className="flex h-[75vh] items-center justify-center overflow-hidden rounded-md border bg-muted/30">
        <img
          src={src}
          alt={alt}
          draggable={false}
          className="max-h-[75vh] max-w-full object-contain"
        />
      </div>
    </div>
  );
}

function SearchDocuments({ 
  onSearch, 
  disabled 
}: { 
  onSearch: (query: string) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query);
    }
  };

  const handleClear = () => {
    setQuery("");
    onSearch(""); 
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 items-center w-full md:w-auto">
      <div className="relative w-full md:w-[250px] lg:w-[300px]">
        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
          <IconSearch className="h-4 w-4 text-muted-foreground" />
        </div>
        <Input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={disabled}
          placeholder="Buscar documentos..."
          className="w-full pl-9 pr-8 h-9 border-muted shadow-sm"
        />
        {query && (
          <button 
            type="button" 
            onClick={handleClear}
            className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground text-sm font-bold"
          >
            &times;
          </button>
        )}
      </div>
      <div className="flex gap-2 w-full sm:w-auto shrink-0">
        <Button type="submit" disabled={disabled || !query.trim()} className="shrink-0 h-9">Buscar</Button>
      </div>
    </form>
  );
}

function ProcessPage() {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const { setBreadcrumbs } = useBreadcrumb();
  const [process, setProcess] = useState<any | null>(null);
  const [images, setImages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('objective');
  
  // Search states
  const [searchResults, setSearchResults] = useState<Document[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const isDocumentOnly = DOCUMENT_ONLY_SLUGS.has(slug ?? '');
  const isAdmin = location.pathname.startsWith('/admin');

  const handleSearch = async (query: string) => {
    if (!query.trim()) {
      setSearchResults(null);
      if (activeTab === 'search-results') {
        setActiveTab(process?.items?.[0]?.slug || 'objective');
      }
      return;
    }
    
    setIsSearching(true);
    try {
      const results = await apiFetch<Document[]>(`/docs/documents/search?q=${encodeURIComponent(query)}`);
      setSearchResults(results);
      setActiveTab('search-results');
    } catch (err) {
      console.error('Error searching documents:', err);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;

    Promise.all([
      apiFetch<Process>(`/processes/${slug}`),
      apiFetch<any[]>(`/items/by-process/${slug}`),
      apiFetch<any[]>(`/images/processes/${slug}`).catch(() => [])
    ])
      .then(([processData, itemsData, imagesData]) => {
        if (!cancelled) {
          setProcess({
            ...processData,
            items: itemsData
          });
          setImages(imagesData || []);

          if (itemsData && itemsData.length > 0) {
            setActiveTab(itemsData[0].slug);
          }
          setBreadcrumbs([
            ['Procesos', '/admin/processes'],
            [processData.name, `/processes/${slug}`],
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
        <div className="grid gap-4 md:grid-cols-[240px_1fr]">
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
          <Skeleton className="h-96 w-full" />
        </div>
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

  // Filter associated documents (exclude objective, characterization, scope, policy)
  const specialIds = new Set<string>();
  if (process?.objective) specialIds.add(process.objective.id);
  if (process?.characterization) specialIds.add(process.characterization.id);
  if (process?.scope) specialIds.add(process.scope.id);
  if (process?.policy) specialIds.add(process.policy.id);
  const associatedDocs = (process?.documents ?? []).filter(
    (d: any) => !specialIds.has(d.id),
  );

  // For document-only processes (goals/policies) in public view: no sidebar, just the first document
  if (isDocumentOnly && !isAdmin) {
    return (
      <section className="mx-auto w-full max-w-7xl space-y-4">
        <Card className="border-border/70 bg-card">
          <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <CardTitle className="text-2xl md:text-3xl">
              {process?.name}
            </CardTitle>
            <SearchDocuments onSearch={handleSearch} disabled={isSearching} />
          </CardHeader>
        </Card>

        <Card>
          <CardContent className="pt-6">
            {activeTab === 'search-results' ? (
              <div className="space-y-4">
                <h3 className="text-lg font-medium">
                  Resultados de búsqueda ({searchResults?.length || 0})
                </h3>
                {searchResults && searchResults.length > 0 ? (
                  <DocumentsTable data={searchResults} />
                ) : (
                  <div className="py-8 text-center text-muted-foreground">
                    No se encontraron documentos
                  </div>
                )}
              </div>
            ) : (
              <DocumentViewer doc={process?.documents?.[0] ?? null} />
            )}
          </CardContent>
        </Card>

        <ImageCarousel images={images} />
      </section>
    );
  }

  const visibleTabs = process?.items?.length > 0
    ? process.items.map((item: any) => ({
      key: item.slug,
      label: item.title,
      icon: IconTarget,
      url: item.url ?? null,
    }))
    : [];

  return (
    <section className="mx-auto w-full max-w-7xl space-y-4">
      <Card className="border-border/70 bg-card">
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <CardTitle className="text-2xl md:text-3xl">
            {process?.name}
          </CardTitle>
          <SearchDocuments onSearch={handleSearch} disabled={isSearching} />
        </CardHeader>
      </Card>

      <div className="grid gap-4 md:grid-cols-[240px_1fr]">
        {/* Sidebar */}
        <nav className="flex flex-col gap-1 rounded-lg border bg-card p-2">
          {visibleTabs.map((tab: any) => (
            tab.url ? (
              <a
                key={tab.key}
                href={tab.url}
                className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors text-left text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <tab.icon size={18} />
                {tab.label}
              </a>
            ) : (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors text-left',
                  activeTab === tab.key
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <tab.icon size={18} />
                {tab.label}
              </button>
            )
          ))}
        </nav>

        {/* Content */}
        <Card>
          <CardHeader>
            <CardTitle>
              {activeTab === 'search-results' 
                ? 'Resultados Búsqueda' 
                : visibleTabs.find((t: any) => t.key === activeTab)?.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activeTab === 'search-results' && (
              <div className="space-y-4">
                {isSearching ? (
                  <div className="py-8 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    Buscando...
                  </div>
                ) : (
                  <>
                    <h3 className="text-lg font-medium">Documentos encontrados ({searchResults?.length || 0})</h3>
                    {searchResults && searchResults.length > 0 ? (
                      <DocumentsTable data={searchResults} />
                    ) : (
                      <div className="py-8 text-center text-muted-foreground">
                        No se encontraron documentos que coincidan con la búsqueda.
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Si es un tab dinamico proveniente de items */}
            {process?.items?.some((i: any) => i.slug === activeTab) && (() => {
              const activeItem = process.items.find((i: any) => i.slug === activeTab);
              const docs = activeItem?.documents ?? [];

              if (slug === 'gestion-integral' && docs.length > 0) {
                const latestDoc = [...docs].sort(
                  (a: any, b: any) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime(),
                )[0];
                return (
                  <>
                    <DocumentViewer doc={latestDoc} />
                  </>
                );
              }

              const typologies = activeItem?.typeItemProcesses ?? [];
              const hasTypologies = typologies.length > 0;
              const hasDocs = docs.length > 0;

              return (
                <div className="space-y-6">
                  {hasDocs && (
                    docs.length === 1 ? (
                      <>
                        <DocumentViewer doc={docs[0]} />
                      </>
                    ) : (
                      <div className="space-y-4">
                        <DocumentsTable data={docs} />
                      </div>
                    )
                  )}

                  {hasTypologies && (
                    <Accordion type="multiple" className="w-full">
                      {typologies.map((typology: any) => {
                        const typeDocs = typology.typeItems ?? [];
                        return (
                          <AccordionItem key={typology.id} value={typology.id}>
                            <AccordionTrigger className="text-base font-semibold hover:no-underline">
                              {typology.name}
                            </AccordionTrigger>
                            <AccordionContent className="pt-4">
                              {typeDocs.length === 1 ? (
                                <DocumentViewer doc={typeDocs[0]} />
                              ) : (
                                <DocumentsTable data={typeDocs} />
                              )}
                            </AccordionContent>
                          </AccordionItem>
                        );
                      })}
                    </Accordion>
                  )}
                </div>
              );
            })()}

            {/* Solo si cae aca porque es un tab de los TABS normales (no dinamicos): */}
            {activeTab === 'objective' && (
              <>
                <DocumentViewer doc={process?.objective ?? null} />
              </>
            )}
            {activeTab === 'characterization' && (
              <>
                <DocumentViewer doc={process?.characterization ?? null} />
              </>
            )}
            {activeTab === 'scope' && (
              <>
                <DocumentViewer doc={process?.scope ?? null} />
              </>
            )}
            {activeTab === 'policy' && (
              <>
                <DocumentViewer doc={process?.policy ?? null} />
              </>
            )}
            {activeTab === 'documents' && (
              <div className="space-y-4">
                <ProcessDocumentSearch
                  processId={process!.id}
                  excludeIds={[...specialIds]}
                />
                <DocumentsTable data={associatedDocs} />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ImageCarousel images={images} />
    </section>
  );
}

export default ProcessPage;
