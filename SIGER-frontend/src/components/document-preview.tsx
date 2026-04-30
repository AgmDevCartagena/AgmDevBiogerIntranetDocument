/* eslint-disable react-refresh/only-export-components */
import { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  IconDownload,
  IconZoomIn,
  IconZoomOut,
  IconZoomReset,
} from '@tabler/icons-react';
import { apiUrl } from '@/lib/api';
import {
  TransformWrapper,
  TransformComponent,
  useControls,
} from 'react-zoom-pan-pinch';

export type PreviewDoc = {
  id: string;
  name: string;
  fileName: string;
  fileMimeType: string;
};

const NATIVE_MIME: Record<string, 'pdf' | 'image'> = {
  'application/pdf': 'pdf',
  'image/png': 'image',
  'image/jpeg': 'image',
  'image/webp': 'image',
  'image/svg+xml': 'image',
};

const DOCX_MIME = [
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export function useDocumentPreview() {
  const [doc, setDoc] = useState<PreviewDoc | null>(null);
  return {
    previewDoc: doc,
    openPreview: (d: PreviewDoc) => setDoc(d),
    closePreview: () => setDoc(null),
  };
}

export function DocumentPreviewDialog({
  doc,
  onClose,
}: {
  doc: PreviewDoc | null;
  onClose: () => void;
}) {
  if (!doc) return null;

  const viewUrl = apiUrl(`/docs/documents/${doc.id}/download`);
  const downloadUrl = apiUrl(
    `/docs/documents/${doc.id}/download?disposition=attachment`,
  );
  const nativeKind = NATIVE_MIME[doc.fileMimeType];
  const isDocx = DOCX_MIME.includes(doc.fileMimeType);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="flex h-[90vh] max-w-5xl flex-col gap-3 p-0 sm:max-w-[90vw]"
        showCloseButton
      >
        <DialogHeader className="flex-row items-center justify-between gap-4 border-b px-6 py-4">
          <div className="min-w-0 flex-1">
            <DialogTitle className="truncate">{doc.name}</DialogTitle>
            <DialogDescription className="truncate">
              {doc.fileName}
            </DialogDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="shrink-0 me-12"
          >
            <a href={downloadUrl} download>
              <IconDownload size={16} className="mr-1.5" />
              Descargar
            </a>
          </Button>
        </DialogHeader>

        <div className="flex-1 overflow-hidden px-2 pb-2">
          {nativeKind === 'pdf' ? (
            <iframe
              src={viewUrl}
              title={doc.name}
              className="h-full w-full rounded-md border"
            />
          ) : nativeKind === 'image' ? (
            <TransformWrapper
              initialScale={1}
              minScale={1}
              maxScale={5}
              centerOnInit
            >
              <div className="flex h-full flex-col gap-2">
                <ImageZoomControls />
                <div className="flex-1 overflow-hidden rounded-md">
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
                      src={viewUrl}
                      alt={doc.name}
                      draggable={false}
                      className="max-h-full max-w-full rounded-md object-contain"
                    />
                  </TransformComponent>
                </div>
              </div>
            </TransformWrapper>
          ) : isDocx ? (
            <DocxViewer url={viewUrl} downloadUrl={downloadUrl} />
          ) : (
            <FallbackView downloadUrl={downloadUrl} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ImageZoomControls() {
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

function DocxViewer({
  url,
  downloadUrl,
}: {
  url: string;
  downloadUrl: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      try {
        const [response, { renderAsync }] = await Promise.all([
          fetch(url, { credentials: 'include' }),
          import('docx-preview'),
        ]);

        if (cancelled || !containerRef.current) return;

        const blob = await response.blob();
        await renderAsync(blob, containerRef.current, undefined, {
          className: 'docx-preview',
          inWrapper: true,
        });
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    render();
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (error) return <FallbackView downloadUrl={downloadUrl} />;

  return (
    <div className="h-full overflow-auto rounded-md border bg-white">
      {loading && (
        <div className="flex h-full items-center justify-center">
          <Skeleton className="h-16 w-48" />
        </div>
      )}
      <div ref={containerRef} />
    </div>
  );
}

function FallbackView({ downloadUrl }: { downloadUrl: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 text-muted-foreground">
      <p className="text-center">
        Vista previa no disponible para este tipo de archivo.
      </p>
      <Button asChild>
        <a href={downloadUrl} download>
          <IconDownload size={16} className="mr-1.5" />
          Descargar archivo
        </a>
      </Button>
    </div>
  );
}
