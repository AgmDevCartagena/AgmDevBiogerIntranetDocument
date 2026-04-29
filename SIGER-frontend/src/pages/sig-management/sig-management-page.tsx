import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { apiFetch, apiUrl } from '@/lib/api';
import { DocumentViewer } from '@/processes/slug';
import {
  IconUpload,
  IconDownload,
  IconTrash,
  IconFile,
} from '@tabler/icons-react';

export default function SigManagementPage() {
  const { slug } = useParams<{ slug: string }>();
  
  const [process, setProcess] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const loadProcess = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<any>('/processes/gestion-integral');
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

  // Buscamos la sección actual basada en el slug de la URL
  const section = process?.items?.find((i: any) => i.slug === slug);
  // Tomamos el último documento basado en fecha de creación
  const doc = section?.documents && section.documents.length > 0
    ? [...section.documents].sort((a: any, b: any) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )[0]
    : null;

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !section) return;
    setUploadError(null);
    setUploading(true);
    try {
      if (section.documents && section.documents.length > 0) {
        await Promise.all(
          section.documents.map((d: any) =>
            apiFetch(`/docs/documents/${d.id}`, { method: 'DELETE' }).catch(() => {})
          )
        );
      }

      const formData = new FormData();
      // Usamos el nombre del archivo como nombre del documento por defecto
      formData.append('name', file.name.split('.')[0]);
      formData.append('code', `doc-${Date.now()}`);
      formData.append('version', '1.0');
      formData.append('publishedAt', new Date().toISOString());
      formData.append('file', file);
      
      // Endpoint específico para la sección (item)
      await apiFetch(`/items/${section.id}/documents`, {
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
    if (!doc || !section) return;
    setUploadError(null);
    try {
      // Eliminar todos los documentos asociados a la sección para limpiar por completo
      if (section.documents && section.documents.length > 0) {
        await Promise.all(
          section.documents.map((d: any) =>
            apiFetch(`/docs/documents/${d.id}`, { method: 'DELETE' })
          )
        );
      }
      loadProcess();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Error al remover archivo',
      );
    }
  }

  if (loading) {
    return (
      <section className="mx-auto w-full max-w-5xl space-y-2">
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

  if (error || !section) {
    return (
      <section className="mx-auto w-full max-w-5xl space-y-2">
        <Card>
          <CardContent>
            <p className="py-8 text-center text-destructive">{error || 'Sección no encontrada'}</p>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-5xl space-y-2">
      <Card className="border-border/70 bg-card">
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <CardTitle className="text-2xl md:text-3xl">
              {section.title}
            </CardTitle>
            <div className="flex items-center gap-2">
              <label className="cursor-pointer">
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  disabled={uploading}
                >
                  <span className="flex items-center gap-2">
                    <IconUpload size={16} />
                    {doc ? 'Actualizar Documento' : 'Subir Documento'}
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
              {doc && (
                <>
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={apiUrl(
                        `/docs/documents/${doc.id}/download?disposition=attachment`,
                      )}
                      download
                    >
                      <IconDownload size={16} className="mr-2" />
                      Descargar
                    </a>
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleRemove}
                  >
                    <IconTrash size={16} className="mr-2" />
                    Eliminar
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="pt-6">
          {doc && (
            <div className="mb-4 flex items-center gap-3 rounded-lg border bg-muted/30 p-3">
              <IconFile size={20} className="text-muted-foreground" />
              <div className="flex flex-1 items-center gap-2 min-w-0">
                <span className="truncate text-sm font-medium">{doc.fileName}</span>
                <Badge variant="secondary">v{doc.version}</Badge>
              </div>
              <span className="text-xs text-muted-foreground">
                Publicado el: {new Date(doc.publishedAt).toLocaleDateString()}
              </span>
            </div>
          )}
          
          <DocumentViewer doc={doc} />
          
          {uploadError && (
            <p className="mt-2 text-sm text-destructive">{uploadError}</p>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
