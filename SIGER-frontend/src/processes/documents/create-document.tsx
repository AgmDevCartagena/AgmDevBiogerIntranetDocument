import { useState } from 'react';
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
import { apiFetch } from '@/lib/api';

export default function CreateDocument() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('name', name);
      if (file) formData.append('file', file);

      await apiFetch(`/processes/${slug}/documents`, {
        method: 'POST',
        body: formData,
      });

      navigate(`/processes/${slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear documento');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-3xl space-y-4">
      <Card className="border-border/70 bg-card">
        <CardHeader>
          <CardTitle className="text-2xl md:text-3xl">
            Nuevo Documento
          </CardTitle>
          <CardDescription>
            Complete los campos para registrar un nuevo documento en el proceso.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <FieldGroup>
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
                  required
                />
                <FieldDescription>
                  Suba el archivo del documento (PDF, Word, Excel).
                </FieldDescription>
              </Field>

              {error && <FieldError>{error}</FieldError>}

              <div className="flex gap-3 pt-2">
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Creando...' : 'Crear documento'}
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
