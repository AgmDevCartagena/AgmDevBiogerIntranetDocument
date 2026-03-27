import { useState, useEffect, useCallback } from 'react';
import { apiFetch, apiUrl } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldDescription,
  FieldError,
} from '@/components/ui/field';
import {
  IconArrowLeft,
  IconChevronRight,
  IconPlus,
  IconEdit,
  IconEye,
  IconDownload,
  IconHistory,
  IconUpload,
  IconTrash,
  IconFile,
} from '@tabler/icons-react';
import {
  useDocumentPreview,
  DocumentPreviewDialog,
} from '@/components/document-preview';

type ProcessSummary = {
  name: string;
  slug: string;
  objective: DocumentItem | null;
  characterization: DocumentItem | null;
};

type DocumentItem = {
  id: string;
  code: string;
  name: string;
  version: string;
  publishedAt: string;
  fileName: string;
  fileMimeType: string;
  fileSizeBytes: number;
};

type HistoryEntry = {
  id: string;
  version: string;
  fileName: string;
  changedAt: string;
  changedBy: { name: string | null; email: string };
};

type View =
  | { kind: 'list' }
  | { kind: 'detail'; process: ProcessSummary }
  | { kind: 'create'; process: ProcessSummary }
  | { kind: 'edit'; process: ProcessSummary; doc: DocumentItem }
  | { kind: 'history'; process: ProcessSummary; doc: DocumentItem };

const DOCUMENT_ONLY_SLUGS = new Set(['objetivos-del-sig', 'politicas-del-sig']);

export default function AdminProcessesPage() {
  const [view, setView] = useState<View>({ kind: 'list' });
  const [processes, setProcesses] = useState<ProcessSummary[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [contentLoading, setContentLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<ProcessSummary[]>('/processes')
      .then((data) =>
        setProcesses(data.filter((p) => !DOCUMENT_ONLY_SLUGS.has(p.slug))),
      )
      .catch((e: Error) => setError(e.message))
      .finally(() => setListLoading(false));
  }, []);

  const loadDetail = useCallback(async (slug: string) => {
    setContentLoading(true);
    setError(null);
    try {
      const [proc, docs] = await Promise.all([
        apiFetch<ProcessSummary>(`/processes/${slug}`),
        apiFetch<DocumentItem[]>(`/processes/${slug}/documents`),
      ]);
      setDocuments(docs);
      return proc;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar proceso');
      return null;
    } finally {
      setContentLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async (docId: string) => {
    setContentLoading(true);
    setError(null);
    try {
      const history = await apiFetch<HistoryEntry[]>(
        `/documents/${docId}/history`,
      );
      setHistoryEntries(history);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar historial');
    } finally {
      setContentLoading(false);
    }
  }, []);

  async function goToDetail(process: ProcessSummary) {
    const updated = await loadDetail(process.slug);
    if (updated) {
      setView({ kind: 'detail', process: updated });
    } else {
      setView({ kind: 'detail', process });
    }
  }

  function goToHistory(process: ProcessSummary, doc: DocumentItem) {
    setView({ kind: 'history', process, doc });
    loadHistory(doc.id);
  }

  function goBack() {
    if (view.kind === 'list') return;
    if (view.kind === 'detail') {
      setView({ kind: 'list' });
    } else {
      const process = view.process;
      goToDetail(process);
    }
  }

  const headerTitle =
    view.kind === 'list'
      ? 'Gestión de Procesos'
      : view.kind === 'detail'
        ? view.process.name
        : view.kind === 'create'
          ? 'Nuevo Documento'
          : view.kind === 'edit'
            ? `Editar: ${view.doc.code}`
            : `Historial: ${view.doc.name}`;

  function renderContent() {
    if (listLoading || contentLoading) {
      return (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      );
    }
    if (error) {
      return <p className="py-8 text-center text-destructive">{error}</p>;
    }
    switch (view.kind) {
      case 'list':
        return <ProcessList processes={processes} onSelect={goToDetail} />;
      case 'detail':
        return (
          <>
            <SpecialDocumentsSection
              process={view.process}
              onRefresh={() => goToDetail(view.process)}
            />
            <Separator className="my-6" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Documentos asociados</h3>
              <Button
                size="sm"
                onClick={() =>
                  setView({ kind: 'create', process: view.process })
                }
              >
                <IconPlus size={16} className="mr-1" />
                Nuevo documento
              </Button>
            </div>
            <DocumentList
              documents={documents}
              onEdit={(doc) =>
                setView({ kind: 'edit', process: view.process, doc })
              }
              onHistory={(doc) => goToHistory(view.process, doc)}
            />
          </>
        );
      case 'create':
        return (
          <CreateForm
            process={view.process}
            onSuccess={() => goToDetail(view.process)}
            onCancel={() => setView({ kind: 'detail', process: view.process })}
          />
        );
      case 'edit':
        return (
          <EditForm
            process={view.process}
            doc={view.doc}
            onSuccess={() => goToDetail(view.process)}
            onCancel={() => setView({ kind: 'detail', process: view.process })}
          />
        );
      case 'history':
        return <HistoryList entries={historyEntries} />;
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-4">
      <Card className="border-border/70 bg-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {view.kind !== 'list' && (
                <Button variant="ghost" size="icon" onClick={goBack}>
                  <IconArrowLeft size={24} />
                </Button>
              )}
              <CardTitle className="text-2xl md:text-3xl">
                {headerTitle}
              </CardTitle>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardContent>{renderContent()}</CardContent>
      </Card>
    </section>
  );
}

// --- Sub-components ---

function SpecialDocumentsSection({
  process,
  onRefresh,
}: {
  process: ProcessSummary;
  onRefresh: () => void;
}) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <SpecialDocUpload
        label="Objetivo del proceso"
        description="Solo PDF e imágenes. Este documento describe el objetivo del proceso."
        document={process.objective}
        endpoint={`/processes/${process.slug}/objective`}
        onRefresh={onRefresh}
      />
      <SpecialDocUpload
        label="Caracterización"
        description="Solo PDF e imágenes. Este documento describe la caracterización del proceso."
        document={process.characterization}
        endpoint={`/processes/${process.slug}/characterization`}
        onRefresh={onRefresh}
      />
    </div>
  );
}

function SpecialDocUpload({
  label,
  description,
  document,
  endpoint,
  onRefresh,
}: {
  label: string;
  description: string;
  document: DocumentItem | null;
  endpoint: string;
  onRefresh: () => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      await apiFetch(endpoint, { method: 'POST', body: formData });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al subir archivo');
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove() {
    setError(null);
    try {
      await apiFetch(endpoint, { method: 'DELETE' });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al remover');
    }
  }

  return (
    <div className="rounded-lg border p-4 space-y-3">
      <div>
        <h4 className="text-sm font-semibold">{label}</h4>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {document ? (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <IconFile size={18} className="shrink-0 text-muted-foreground" />
            <span className="truncate text-sm">{document.fileName}</span>
            <Badge variant="secondary" className="shrink-0">
              v{document.version}
            </Badge>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button variant="ghost" size="icon" title="Descargar" asChild>
              <a
                href={apiUrl(
                  `/documents/${document.id}/download?disposition=attachment`,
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
        <div>
          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed p-3 text-sm text-muted-foreground transition-colors hover:bg-muted">
            <IconUpload size={18} />
            {uploading ? 'Subiendo...' : 'Seleccionar archivo'}
            <input
              type="file"
              accept="application/pdf,image/*"
              className="hidden"
              onChange={handleUpload}
              disabled={uploading}
            />
          </label>
        </div>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function ProcessList({
  processes,
  onSelect,
}: {
  processes: ProcessSummary[];
  onSelect: (p: ProcessSummary) => void;
}) {
  if (processes.length === 0) {
    return (
      <p className="py-8 text-center text-muted-foreground">
        No hay procesos registrados.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-border">
      {processes.map((p) => (
        <li key={p.slug}>
          <button
            onClick={() => onSelect(p)}
            className="flex w-full items-center justify-between rounded-lg px-4 py-3 text-left transition-colors hover:bg-muted"
          >
            <span className="text-sm font-medium">{p.name}</span>
            <IconChevronRight className="size-4 text-muted-foreground" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function DocumentList({
  documents,
  onEdit,
  onHistory,
}: {
  documents: DocumentItem[];
  onEdit: (doc: DocumentItem) => void;
  onHistory: (doc: DocumentItem) => void;
}) {
  const { previewDoc, openPreview, closePreview } = useDocumentPreview();

  if (documents.length === 0) {
    return (
      <p className="py-8 text-center text-muted-foreground">
        No hay documentos en este proceso.
      </p>
    );
  }
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Código</TableHead>
            <TableHead>Nombre</TableHead>
            <TableHead>Versión</TableHead>
            <TableHead>Publicado</TableHead>
            <TableHead>Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {documents.map((doc) => {
            const downloadUrl = apiUrl(
              `/documents/${doc.id}/download?disposition=attachment`,
            );
            return (
              <TableRow key={doc.id}>
                <TableCell className="font-mono text-xs">{doc.code}</TableCell>
                <TableCell>{doc.name}</TableCell>
                <TableCell>{doc.version}</TableCell>
                <TableCell>
                  {new Date(doc.publishedAt).toLocaleDateString('es-CO')}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Editar"
                      onClick={() => onEdit(doc)}
                    >
                      <IconEdit size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Visualizar"
                      onClick={() => openPreview(doc)}
                    >
                      <IconEye size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Descargar"
                      asChild
                    >
                      <a href={downloadUrl} download>
                        <IconDownload size={16} />
                      </a>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Historial de versiones"
                      onClick={() => onHistory(doc)}
                    >
                      <IconHistory size={16} />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <DocumentPreviewDialog doc={previewDoc} onClose={closePreview} />
    </>
  );
}

function CreateForm({
  process,
  onSuccess,
  onCancel,
}: {
  process: ProcessSummary;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) return;
    setError(null);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('file', file);
      await apiFetch(`/processes/${process.slug}/documents`, {
        method: 'POST',
        body: formData,
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear documento');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="create-name">Nombre del documento</FieldLabel>
          <Input
            id="create-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej: Procedimiento de control de documentos"
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="create-file">Archivo</FieldLabel>
          <Input
            id="create-file"
            type="file"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            required
          />
          <FieldDescription>
            Formatos admitidos: PDF, Word, Excel, imágenes. Máximo 50 MB.
          </FieldDescription>
        </Field>
        {error && <FieldError>{error}</FieldError>}
        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Creando...' : 'Crear documento'}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

function EditForm({
  process,
  doc,
  onSuccess,
  onCancel,
}: {
  process: ProcessSummary;
  doc: DocumentItem;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(doc.name);
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function incrementVersion(v: string) {
    const parts = v.split('.');
    const minor = parseInt(parts[1] ?? '0', 10) + 1;
    return `${parts[0]}.${minor}`;
  }

  const nextVersion = file ? incrementVersion(doc.version) : null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      if (file) formData.append('file', file);
      await apiFetch(`/processes/${process.slug}/documents/${doc.code}`, {
        method: 'PATCH',
        body: formData,
      });
      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al actualizar documento',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field>
            <FieldLabel>Código</FieldLabel>
            <Input value={doc.code} disabled />
          </Field>
          <Field>
            <FieldLabel>Versión actual</FieldLabel>
            <Input
              value={
                nextVersion ? `${doc.version} → ${nextVersion}` : doc.version
              }
              disabled
            />
            {nextVersion && (
              <FieldDescription>
                Se actualizará automáticamente al guardar.
              </FieldDescription>
            )}
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="edit-name">Nombre del documento</FieldLabel>
          <Input
            id="edit-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="edit-file">Reemplazar archivo</FieldLabel>
          <Input
            id="edit-file"
            type="file"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <FieldDescription>
            Archivo actual: <strong>{doc.fileName}</strong>. Seleccione solo si
            desea reemplazarlo.
          </FieldDescription>
        </Field>
        {error && <FieldError>{error}</FieldError>}
        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Guardando...' : 'Guardar cambios'}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

function HistoryList({ entries }: { entries: HistoryEntry[] }) {
  if (entries.length === 0) {
    return (
      <div className="py-8 text-center space-y-1">
        <p className="text-muted-foreground">
          No hay versiones anteriores para este documento.
        </p>
        <p className="text-sm text-muted-foreground">
          El historial se genera al reemplazar el archivo.
        </p>
      </div>
    );
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Versión</TableHead>
          <TableHead>Archivo</TableHead>
          <TableHead>Fecha</TableHead>
          <TableHead>Modificado por</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <TableRow key={entry.id}>
            <TableCell className="font-mono text-xs">{entry.version}</TableCell>
            <TableCell className="text-sm">{entry.fileName}</TableCell>
            <TableCell>
              {new Date(entry.changedAt).toLocaleDateString('es-CO')}
            </TableCell>
            <TableCell>
              {entry.changedBy.name ?? entry.changedBy.email}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
