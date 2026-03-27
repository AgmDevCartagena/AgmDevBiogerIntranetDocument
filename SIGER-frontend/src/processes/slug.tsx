import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBreadcrumb } from '@/context/BreadcrumbContext';
import { Skeleton } from '@/components/ui/skeleton';
import DocumentsTable from '@/documents/documents-table';
import { apiFetch, apiUrl } from '@/lib/api';
import type { Process } from '@/models/Process';
import type { Document } from '@/models/Document';
import { useEffect, useState } from 'react';
import { useParams, useLocation } from 'react-router';
import { cn } from '@/lib/utils';
import { ProcessDocumentSearch } from '@/components/global-search';
import {
  TransformWrapper,
  TransformComponent,
  useControls,
} from 'react-zoom-pan-pinch';
import {
  IconTarget,
  IconFileDescription,
  IconFiles,
  IconZoomIn,
  IconZoomOut,
  IconZoomReset,
} from '@tabler/icons-react';

type Tab = 'objective' | 'characterization' | 'scope' | 'policy' | 'documents';

const TABS: { key: Tab; label: string; icon: typeof IconTarget }[] = [
  { key: 'objective', label: 'Objetivo del Proceso', icon: IconTarget },
  {
    key: 'characterization',
    label: 'Caracterización',
    icon: IconFileDescription,
  },
  { key: 'documents', label: 'Documentos Asociados', icon: IconFiles },
];

const DOCUMENT_ONLY_SLUGS = new Set(['objetivos-del-sgi', 'politicas-del-sgi']);

const MANAGEMENT_SLUG = 'gestion-integral';
const MANAGEMENT_TABS: { key: Tab; label: string; icon: typeof IconTarget }[] =
  [
    { key: 'objective', label: 'Gestión Integral', icon: IconTarget },
    { key: 'scope', label: 'Alcance', icon: IconTarget },
    { key: 'policy', label: 'Políticas del SIG', icon: IconFileDescription },
  ];

function DocumentViewer({ doc }: { doc: Document | null }) {
  if (!doc) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground">
        No hay documento cargado para esta sección.
      </div>
    );
  }

  const viewUrl = apiUrl(`/documents/${doc.id}/download`);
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

function ImageControls() {
  const { zoomIn, zoomOut, resetTransform } = useControls();
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => zoomIn()}
        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        title="Acercar"
      >
        <IconZoomIn size={18} />
      </button>
      <button
        type="button"
        onClick={() => zoomOut()}
        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        title="Alejar"
      >
        <IconZoomOut size={18} />
      </button>
      <button
        type="button"
        onClick={() => resetTransform()}
        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        title="Restablecer"
      >
        <IconZoomReset size={18} />
      </button>
    </div>
  );
}

function ImageViewer({ src, alt }: { src: string; alt: string }) {
  return (
    <TransformWrapper initialScale={1} minScale={1} maxScale={5} centerOnInit>
      <div className="space-y-2">
        <ImageControls />
        <div className="h-[75vh] overflow-hidden rounded-md border bg-muted/30">
          <TransformComponent
            wrapperStyle={{ width: '100%', height: '100%' }}
            contentStyle={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <img
              src={src}
              alt={alt}
              draggable={false}
              className="max-h-[75vh] max-w-full object-contain"
            />
          </TransformComponent>
        </div>
      </div>
    </TransformWrapper>
  );
}

function ProcessPage() {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const { setBreadcrumbs } = useBreadcrumb();
  const [process, setProcess] = useState<Process | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('objective');

  const isDocumentOnly = DOCUMENT_ONLY_SLUGS.has(slug ?? '');
  const isAdmin = location.pathname.startsWith('/admin');

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;

    apiFetch<Process>(`/processes/${slug}`)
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
    (d) => !specialIds.has(d.id),
  );

  // For document-only processes (goals/policies) in public view: no sidebar, just the document
  if (isDocumentOnly && !isAdmin) {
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
          <CardContent className="pt-6">
            <DocumentViewer doc={process?.objective ?? null} />
          </CardContent>
        </Card>
      </section>
    );
  }

  // For document-only processes in admin view: single tab renamed
  const isManagement = slug === MANAGEMENT_SLUG;
  const visibleTabs = isDocumentOnly
    ? [
        {
          key: 'objective' as Tab,
          label: 'Visualización de documento',
          icon: IconTarget,
        },
      ]
    : isManagement
      ? MANAGEMENT_TABS
      : TABS;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-4">
      <Card className="border-border/70 bg-card">
        <CardHeader>
          <CardTitle className="text-2xl md:text-3xl">
            {process?.name}
          </CardTitle>
        </CardHeader>
      </Card>

      <div className="grid gap-4 md:grid-cols-[240px_1fr]">
        {/* Sidebar */}
        <nav className="flex flex-col gap-1 rounded-lg border bg-card p-2">
          {isManagement && (
            <h3 className="px-3 py-2 text-sm font-semibold text-foreground">
              Gestión Integral
            </h3>
          )}
          {visibleTabs.map((tab) => (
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
          ))}
        </nav>

        {/* Content */}
        <Card>
          <CardHeader>
            <CardTitle>
              {visibleTabs.find((t) => t.key === activeTab)?.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activeTab === 'objective' && (
              <DocumentViewer doc={process?.objective ?? null} />
            )}
            {activeTab === 'characterization' && (
              <DocumentViewer doc={process?.characterization ?? null} />
            )}
            {activeTab === 'scope' && (
              <DocumentViewer doc={process?.scope ?? null} />
            )}
            {activeTab === 'policy' && (
              <DocumentViewer doc={process?.policy ?? null} />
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
    </section>
  );
}

export default ProcessPage;
