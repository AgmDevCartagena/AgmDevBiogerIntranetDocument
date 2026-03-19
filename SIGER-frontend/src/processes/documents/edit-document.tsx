import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldDescription,
  FieldError,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiFetch } from '@/lib/api';
import { Document } from '@/models/Document';

export default function EditDocument() {
  const { slug, code } = useParams<{ slug: string; code: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [currentFileName, setCurrentFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug || !code) return;
    let cancelled = false;

    apiFetch<Document>(`/processes/${slug}/documents/${code}`)
      .then((doc) => {
        if (cancelled) return;
        setName(doc.name);
        setCurrentFileName(doc.name);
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
  }, [slug, code]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('name', name);
      if (file) formData.append('file', file);

      await apiFetch(`/processes/${slug}/documents/${code}`, {
        method: 'PATCH',
        body: formData,
      });

      navigate(`/processes/${slug}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al actualizar documento',
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <section className="mx-auto w-full max-w-3xl space-y-4">
        <Card className="border-border/70 bg-card">
          <CardHeader>
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-5 w-96" />
          </CardHeader>
          <CardContent className="space-y-6">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-3xl space-y-4">
      <Card className="border-border/70 bg-card">
        <CardHeader>
          <CardTitle className="text-2xl md:text-3xl">
            Editar Documento
          </CardTitle>
          <CardDescription>
            Modifique los campos necesarios y guarde los cambios. Código:{' '}
            <strong>{code}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <FieldGroup>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="code">Código</FieldLabel>
                  <Input id="code" value={code} disabled />
                  <FieldDescription>
                    El código no puede ser modificado.
                  </FieldDescription>
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="name">Nombre del documento</FieldLabel>
                <Input
                  id="name"
                  placeholder="Ej: Procedimiento de control de documentos"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="file">Archivo</FieldLabel>
                <Input
                  id="file"
                  type="file"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
                {currentFileName && (
                  <FieldDescription>
                    Archivo actual: <strong>{currentFileName}</strong>.
                    Seleccione un nuevo archivo solo si desea reemplazarlo.
                  </FieldDescription>
                )}
              </Field>

              {error && <FieldError>{error}</FieldError>}

              <div className="flex gap-3 pt-2">
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Guardando...' : 'Guardar cambios'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(`/processes/${slug}`)}
                >
                  Cancelar
                </Button>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
