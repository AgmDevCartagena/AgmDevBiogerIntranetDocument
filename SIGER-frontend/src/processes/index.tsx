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

type TypeItemProcessSummary = {
  id: string;
  name: string;
  typeItems: DocumentItem[];
};

type ProcessItemSummary = {
  id: string;
  title: string;
  slug: string;
  documents: DocumentItem[];
  typeItemProcesses?: TypeItemProcessSummary[];
};

type ProcessSummary = {
  id: string;
  name: string;
  slug: string;
  objective: DocumentItem | null;
  characterization: DocumentItem | null;
  items?: ProcessItemSummary[];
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
  | { kind: 'create'; process: ProcessSummary; item: ProcessItemSummary }
  | { kind: 'create-type-doc'; process: ProcessSummary; type: TypeItemProcessSummary }
  | { kind: 'edit'; process: ProcessSummary; doc: DocumentItem; item?: ProcessItemSummary; type?: TypeItemProcessSummary }
  | { kind: 'history'; process: ProcessSummary; doc: DocumentItem }
  | { kind: 'create-section'; process: ProcessSummary }
  | { kind: 'create-typology'; process: ProcessSummary; item: ProcessItemSummary }
  | { kind: 'edit-section'; process: ProcessSummary; item: ProcessItemSummary }
  | { kind: 'edit-typology'; process: ProcessSummary; item: ProcessItemSummary; type: TypeItemProcessSummary };

const DOCUMENT_ONLY_SLUGS = new Set([
  'objetivos-del-sig',
  'politicas-del-sig',
  'gestion-integral',
]);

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
      const proc = await apiFetch<any>(`/processes/${slug}`);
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
        `/docs/documents/${docId}/history`,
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
        : view.kind === 'create' || view.kind === 'create-type-doc'
          ? 'Nuevo Documento'
          : view.kind === 'create-section'
            ? 'Nueva Sección'
            : view.kind === 'create-typology'
              ? 'Nueva Tipología'
              : view.kind === 'edit-section'
                ? `Editar Sección: ${view.item.title}`
                : view.kind === 'edit-typology'
                  ? `Editar Tipología: ${view.type.name}`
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
            <Separator className="my-6" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Secciones asociadas</h3>
              <Button
                size="sm"
                onClick={() =>
                  setView({ kind: 'create-section', process: view.process })
                }
              >
                <IconPlus size={16} className="mr-1" />
                Nueva sección
              </Button>
            </div>
            {view.process.items && view.process.items.length > 0 ? (
              <div className="space-y-4">
                {view.process.items.map((item) => (
                  <ProcessItemSection
                    key={item.id}
                    item={item}
                    process={view.process}
                    onViewChange={setView}
                    onHistory={goToHistory}
                    onRefresh={() => goToDetail(view.process)}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No hay secciones asociadas registradas en este proceso.</p>
            )}
          </>
        );
      case 'create':
        return (
          <CreateForm
            process={view.process}
            item={view.item}
            onSuccess={() => goToDetail(view.process)}
            onCancel={() => setView({ kind: 'detail', process: view.process })}
          />
        );
      case 'create-type-doc':
        return (
          <CreateForm
            process={view.process}
            type={view.type}
            onSuccess={() => goToDetail(view.process)}
            onCancel={() => setView({ kind: 'detail', process: view.process })}
          />
        );
      case 'edit':
        return (
          <EditForm
            process={view.process}
            item={view.item}
            type={view.type}
            doc={view.doc}
            onSuccess={() => goToDetail(view.process)}
            onCancel={() => setView({ kind: 'detail', process: view.process })}
          />
        );
      case 'create-section':
        return (
          <CreateSectionForm
            process={view.process}
            onSuccess={() => goToDetail(view.process)}
            onCancel={() => setView({ kind: 'detail', process: view.process })}
          />
        );
      case 'create-typology':
        return (
          <CreateTypologyForm
            item={view.item}
            onSuccess={() => goToDetail(view.process)}
            onCancel={() => setView({ kind: 'detail', process: view.process })}
          />
        );
      case 'edit-section':
        return (
          <EditSectionForm
            item={view.item}
            onSuccess={() => goToDetail(view.process)}
            onCancel={() => setView({ kind: 'detail', process: view.process })}
          />
        );
      case 'edit-typology':
        return (
          <EditTypologyForm
            type={view.type}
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
  onDelete,
}: {
  documents: DocumentItem[] | undefined;
  onEdit: (doc: DocumentItem) => void;
  onHistory: (doc: DocumentItem) => void;
  onDelete: (doc: DocumentItem) => void;
}) {
  const { previewDoc, openPreview, closePreview } = useDocumentPreview();

  if (!documents || !Array.isArray(documents) || documents.length === 0) {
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
              `/docs/documents/${doc.id}/download?disposition=attachment`,
            );
            return (
              <TableRow key={doc.id}>
                <TableCell className="font-mono text-xs">{doc.code}</TableCell>
                <TableCell>{doc.name}</TableCell>
                <TableCell>{doc.version}</TableCell>
                <TableCell>
                  {new Date(doc.publishedAt).toLocaleDateString('es-CO', { timeZone: 'UTC' })}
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
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      title="Eliminar documento"
                      onClick={() => onDelete(doc)}
                    >
                      <IconTrash size={16} />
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

function CreateSectionForm({
  process,
  onSuccess,
  onCancel,
}: {
  process: ProcessSummary;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title) return;
    setError(null);
    setSubmitting(true);
    try {
      // Create a slug from the title (simple approach for the request)
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      
      await apiFetch(`/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
           processId: (process as any).id, 
           title: title,
           slug: slug
        }),
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear la sección');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="create-section-title">Nombre de la sección</FieldLabel>
          <Input
            id="create-section-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej: Manuales de usuario"
            required
          />
        </Field>
        {error && <FieldError>{error}</FieldError>}
        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Creando...' : 'Crear sección'}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

function CreateTypologyForm({
  item,
  onSuccess,
  onCancel,
}: {
  item: ProcessItemSummary;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name) return;
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch(`/types`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, itemId: item.id }),
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear tipología');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="type-name">Nombre de la tipología</FieldLabel>
          <Input
            id="type-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej: Manuales, Formatos, etc."
            required
          />
        </Field>
        {error && <FieldError>{error}</FieldError>}
        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Creando...' : 'Crear tipología'}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

function EditSectionForm({
  item,
  onSuccess,
  onCancel,
}: {
  item: ProcessItemSummary;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(item.title);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      const slug = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      await apiFetch(`/items/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim(), slug })
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al editar la sección');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="edit-section-title">Nombre de la sección</FieldLabel>
          <Input
            id="edit-section-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej: Manuales de usuario"
            required
          />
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

function EditTypologyForm({
  type,
  onSuccess,
  onCancel,
}: {
  type: TypeItemProcessSummary;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(type.name);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch(`/types/${type.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() })
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al editar la tipología');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="edit-type-name">Nombre de la tipología</FieldLabel>
          <Input
            id="edit-type-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej: Manuales, Formatos, etc."
            required
          />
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

function CreateForm({
  process,
  item,
  type,
  onSuccess,
  onCancel,
}: {
  process: ProcessSummary;
  item?: ProcessItemSummary;
  type?: TypeItemProcessSummary;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [version, setVersion] = useState('1.0');
  const [publishedAt, setPublishedAt] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file || !name.trim() || !code.trim() || !version.trim() || !publishedAt) return;
    setError(null);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('code', code.trim());
      formData.append('version', version.trim());
      formData.append('publishedAt', publishedAt);
      formData.append('file', file);

      // Use the specific endpoint based on whether it's for an item or a type
      const endpoint = item 
        ? `/items/${item.id}/documents`
        : `/types/${type?.id}/documents`;

      await apiFetch(endpoint, {
        method: 'POST',
        body: formData, // apiFetch should handle FormData without setting Content-Type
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
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="create-code">Código</FieldLabel>
            <Input
              id="create-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Ej: DOC-001"
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="create-version">Versión</FieldLabel>
            <Input
              id="create-version"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="Ej: 1.0"
              required
            />
          </Field>
        </div>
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
          <FieldLabel htmlFor="create-published-at">Fecha de publicación</FieldLabel>
          <Input
            id="create-published-at"
            type="date"
            value={publishedAt}
            onChange={(e) => setPublishedAt(e.target.value)}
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
            Formatos admitidos: PDF, Word, Excel, imágenes. Máximo 100 MB.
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
  item,
  type,
  doc,
  onSuccess,
  onCancel,
}: {
  process: ProcessSummary;
  item?: ProcessItemSummary;
  type?: TypeItemProcessSummary;
  doc: DocumentItem;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(doc.name);
  const [code, setCode] = useState(doc.code);
  const [version, setVersion] = useState(doc.version);
  const [publishedAt, setPublishedAt] = useState(
    doc.publishedAt ? doc.publishedAt.slice(0, 10) : '',
  );
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('code', code.trim());
      formData.append('version', version.trim());
      formData.append('publishedAt', publishedAt);
      if (file) formData.append('file', file);

      // Use the specific endpoint based on whether it's for an item or a type
      const endpoint = item 
        ? `/items/${item.id}/documents/${doc.code}`
        : `/types/${type?.id}/documents/${doc.code}`;

      await apiFetch(endpoint, {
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
            <FieldLabel htmlFor="edit-code">Código</FieldLabel>
            <Input
              id="edit-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="edit-version">Versión</FieldLabel>
            <Input
              id="edit-version"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              required
            />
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
          <FieldLabel htmlFor="edit-published-at">Fecha de publicación</FieldLabel>
          <Input
            id="edit-published-at"
            type="date"
            value={publishedAt}
            onChange={(e) => setPublishedAt(e.target.value)}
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
              {new Date(entry.changedAt).toLocaleDateString('es-CO', { timeZone: 'UTC' })}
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

function ProcessItemSection({
  item,
  process,
  onViewChange,
  onHistory,
  onRefresh,
}: {
  item: ProcessItemSummary;
  process: ProcessSummary;
  onViewChange: (view: View) => void;
  onHistory: (process: ProcessSummary, doc: DocumentItem) => void;
  onRefresh: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);

  async function handleDeleteSection() {
    if (!window.confirm(`¿Estás seguro de eliminar la sección "${item.title}"?`)) return;
    try {
      await apiFetch(`/items/${item.id}`, { method: 'DELETE' });
      onRefresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Error al eliminar');
    }
  }

  async function handleDeleteTypology(type: TypeItemProcessSummary) {
    if (!window.confirm(`¿Estás seguro de eliminar la tipología "${type.name}"?`)) return;
    try {
      await apiFetch(`/types/${type.id}`, { method: 'DELETE' });
      onRefresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Error al eliminar');
    }
  }

  async function handleDeleteDocument(doc: DocumentItem) {
    if (!window.confirm(`¿Estás seguro de eliminar el documento "${doc.name}"?`)) return;
    try {
      await apiFetch(`/docs/documents/${doc.id}`, { method: 'DELETE' });
      onRefresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Error al eliminar documento');
    }
  }

  return (
    <div className="rounded-lg border bg-card shadow-sm overflow-hidden">
      <div className="flex items-center justify-between bg-muted/20 pr-4">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex flex-1 items-center justify-between p-4 transition-colors hover:bg-muted/40"
        >
          <h4 className="text-md font-semibold text-primary">{item.title}</h4>
          <IconChevronRight
            className={`size-5 text-muted-foreground transition-transform ${
              isOpen ? 'rotate-90' : ''
            }`}
          />
        </button>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              onViewChange({ kind: 'edit-section', process, item });
            }}
            title="Editar sección"
          >
            <IconEdit size={16} />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteSection();
            }}
            title="Eliminar sección"
          >
            <IconTrash size={16} />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onViewChange({ kind: 'create-typology', process, item })}
            title="Añadir tipología"
          >
            <IconPlus size={16} />
            <span className="ml-1 hidden md:inline">Tipología</span>
          </Button>
        </div>
      </div>
      {isOpen && (
        <div className="border-t p-4 space-y-6">
          {/* Section Direct Documents */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h5 className="font-medium text-sm text-foreground">
                Documentos generales de la sección
              </h5>
              <Button
                size="xs"
                variant="outline"
                onClick={() =>
                  onViewChange({ kind: 'create', process, item })
                }
              >
                <IconPlus size={14} className="mr-1" />
                Añadir documento
              </Button>
            </div>
            <DocumentList
              documents={item.documents}
              onEdit={(doc) =>
                onViewChange({ kind: 'edit', process, doc, item })
              }
              onHistory={(doc) => onHistory(process, doc)}
              onDelete={handleDeleteDocument}
            />
          </div>

          {/* Typologies */}
          {item.typeItemProcesses && item.typeItemProcesses.length > 0 && (
            <div className="space-y-4 pt-4 border-t">
              <h5 className="font-medium text-sm text-foreground">
                Tipologías
              </h5>
              <div className="space-y-4 ml-4">
                {item.typeItemProcesses.map((type) => (
                  <div key={type.id} className="space-y-2 border-l-2 pl-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <h6 className="text-sm font-semibold text-muted-foreground">
                          {type.name}
                        </h6>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6"
                          onClick={() => onViewChange({ kind: 'edit-typology', process, item, type })}
                          title="Editar tipología"
                        >
                          <IconEdit size={14} />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => handleDeleteTypology(type)}
                          title="Eliminar tipología"
                        >
                          <IconTrash size={14} />
                        </Button>
                      </div>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => onViewChange({ kind: 'create-type-doc', process, type })}
                      >
                        <IconPlus size={14} className="mr-1" />
                        Subir a {type.name}
                      </Button>
                    </div>
                    <DocumentList
                      documents={type.typeItems}
                      onEdit={(doc) =>
                        onViewChange({ kind: 'edit', process, doc, type })
                      }
                      onHistory={(doc) => onHistory(process, doc)}
                      onDelete={handleDeleteDocument}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
