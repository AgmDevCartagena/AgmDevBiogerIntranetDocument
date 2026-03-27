import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { apiFetch, apiUrl } from '@/lib/api';
import {
  IconUpload,
  IconDownload,
  IconTrash,
  IconFile,
} from '@tabler/icons-react';

type ProcessData = {
  name: string;
  slug: string;
  objective: {
    id: string;
    code: string;
    name: string;
    version: string;
    fileName: string;
    fileMimeType: string;
    fileSizeBytes: number;
  } | null;
  scope: {
    id: string;
    code: string;
    name: string;
    version: string;
    fileName: string;
    fileMimeType: string;
    fileSizeBytes: number;
  } | null;
  policy: {
    id: string;
    code: string;
    name: string;
    version: string;
    fileName: string;
    fileMimeType: string;
    fileSizeBytes: number;
  } | null;
};

type DocumentType = 'objective' | 'scope' | 'policy';

const PAGE_CONFIG: Record<DocumentType, { title: string; endpoint: string; label: string }> = {
  objective: {
    title: 'Gestión Integral',
    endpoint: 'objective',
    label: 'Gestión Integral',
  },
  scope: {
    title: 'Alcance',
    endpoint: 'scope',
    label: 'Alcance del SIG',
  },
  policy: {
    title: 'Políticas del SIG',
    endpoint: 'policy',
    label: 'Políticas del SIG',
  },
};

export default function SigManagementPage() {
  const { type } = useParams<{ type: string }>();
  const docType = (type === 'objective' || type === 'scope' || type === 'policy') ? type : 'objective';
  const config = PAGE_CONFIG[docType];
  
  const [process, setProcess] = useState<ProcessData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const loadProcess = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<ProcessData>('/processes/gestion-integral');
      setProcess(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProcess();
  }, [loadProcess]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      await apiFetch(`/processes/gestion-integral/${config.endpoint}`, {
        method: 'POST',
        body: formData,
      });
      loadProcess();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Error al subir archivo',
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove() {
    setUploadError(null);
    try {
      await apiFetch(`/processes/gestion-integral/${config.endpoint}`, { method: 'DELETE' });
      loadProcess();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Error al remover archivo',
      );
    }
  }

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
            <Skeleton className="h-32 w-full" />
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

  let doc = null;
  if (docType === 'objective') doc = process?.objective ?? null;
  else if (docType === 'scope') doc = process?.scope ?? null;
  else if (docType === 'policy') doc = process?.policy ?? null;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-4">
      <Card className="border-border/70 bg-card">
        <CardHeader>
          <CardTitle className="text-2xl md:text-3xl">
            {config.title}
          </CardTitle>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{config.label}</CardTitle>
          <p className="text-sm text-muted-foreground">
            Solo PDF e imágenes. Suba o reemplace el documento asociado.
          </p>
        </CardHeader>
        <CardContent>
          {doc ? (
            <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
              <div className="flex items-center gap-3 min-w-0">
                <IconFile
                  size={20}
                  className="shrink-0 text-muted-foreground"
                />
                <span className="truncate text-sm font-medium">
                  {doc.fileName}
                </span>
                <Badge variant="secondary" className="shrink-0">
                  v{doc.version}
                </Badge>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <label className="cursor-pointer">
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Reemplazar"
                    asChild
                  >
                    <span>
                      <IconUpload size={16} />
                    </span>
                  </Button>
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    className="hidden"
                    onChange={handleUpload}
                    disabled={uploading}
                  />
                </label>
                <Button variant="ghost" size="icon" title="Descargar" asChild>
                  <a
                    href={apiUrl(
                      `/documents/${doc.id}/download?disposition=attachment`,
                    )}
                    download
                  >
                    <IconDownload size={16} />
                  </a>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Remover"
                  onClick={handleRemove}
                >
                  <IconTrash size={16} />
                </Button>
              </div>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed p-6 text-sm text-muted-foreground transition-colors hover:bg-muted">
              <IconUpload size={20} />
              {uploading ? 'Subiendo...' : 'Seleccionar archivo para subir'}
              <input
                type="file"
                accept="application/pdf,image/*"
                className="hidden"
                onChange={handleUpload}
                disabled={uploading}
              />
            </label>
          )}
          {uploadError && (
            <p className="mt-2 text-sm text-destructive">{uploadError}</p>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
