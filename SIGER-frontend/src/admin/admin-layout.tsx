import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '@/hooks/useAuth';
import { apiFetch, apiUrl } from '@/lib/api';
import {
  IconFileText,
  IconUsers,
  IconLogout,
  IconTarget,
  IconClipboardText,
  IconSettings,
  IconChevronDown,
  IconChevronRight,
  IconPlus,
  IconFileCertificate,
  IconPhoto,
  IconTrash,
  IconLoader2,
  IconEdit,
} from '@tabler/icons-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuAction,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { ComputerIcon } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const navItems = [
  {
    label: 'Configuración de procesos',
    path: '/admin/processes',
    icon: IconFileText,
    requiredRole: 'EDITOR' as const,
  },
  {
    label: 'Gestión de usuarios',
    path: '/admin/users',
    icon: IconUsers,
    requiredRole: 'ADMIN' as const,
  },
  {
    label: 'Política Integral',
    path: '/admin/document/politicas-del-sig',
    icon: IconClipboardText,
    requiredRole: 'EDITOR' as const,
  },
  {
    label: 'Objetivos del SIG',
    path: '/admin/document/objetivos-del-sig',
    icon: IconTarget,
    requiredRole: 'EDITOR' as const,
  },
  {
    label: 'Carrusel de Imágenes',
    path: '/admin/images',
    icon: IconPhoto,
    requiredRole: 'EDITOR' as const,
  },
  {
    label: 'Gestión de procesos',
    path: '/',
    icon: ComputerIcon,
    requiredRole: 'EDITOR' as const,
  },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  
  const [dropdownOpen, setDropdownOpen] = useState(true);
  const [sigSections, setSigSections] = useState<any[]>([]);
  const [processId, setProcessId] = useState<string | null>(null);
  
  // Estado para el modal de creación de sección
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [newSectionUrl, setNewSectionUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Estado para edición y eliminación de sección
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editSectionId, setEditSectionId] = useState<string | null>(null);
  const [editSectionTitle, setEditSectionTitle] = useState('');
  const [editSectionUrl, setEditSectionUrl] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteSectionId, setDeleteSectionId] = useState<string | null>(null);
  const [deleteSectionName, setDeleteSectionName] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const loadSections = () => {
    apiFetch<any>('/processes/gestion-integral')
      .then((data) => {
        if (data) {
          setProcessId(data.id);
          if (data.items) {
            const items = data.items.map((item: any) => ({
              id: item.id,
              slug: item.slug,
              label: item.title,
              path: `/admin/sig-management/${item.slug}`,
              url: item.url ?? null,
              icon: IconFileCertificate,
              requiredRole: 'EDITOR' as const,
            }));
            setSigSections(items);
          }
        }
      })
      .catch((err) => console.error('Error cargando secciones SIG:', err));
  };

  useEffect(() => {
    loadSections();
  }, []);

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSectionTitle || !processId) return;

    setIsSubmitting(true);
    try {
      const slug = newSectionTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      await apiFetch('/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          processId,
          title: newSectionTitle,
          slug,
          url: newSectionUrl.trim() || null,
        }),
      });
      setNewSectionTitle('');
      setNewSectionUrl('');
      setIsCreateOpen(false);
      loadSections(); // Recargar la lista
    } catch (err) {
      alert('Error al crear la sección');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditSectionModal = (child: any) => {
    setEditSectionId(child.id);
    setEditSectionTitle(child.label);
    setEditSectionUrl(child.url ?? '');
    setIsEditOpen(true);
  };

  const handleEditSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSectionId || !editSectionTitle) return;

    setIsEditing(true);
    try {
      const slug = editSectionTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      await apiFetch(`/items/${editSectionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editSectionTitle,
          slug,
          url: editSectionUrl.trim() || null,
        }),
      });
      setIsEditOpen(false);
      loadSections();
    } catch (err) {
      alert('Error al editar la sección');
    } finally {
      setIsEditing(false);
    }
  };

  const openDeleteSectionModal = (child: any) => {
    setDeleteSectionId(child.id);
    setDeleteSectionName(child.label);
    setIsDeleteOpen(true);
  };

  const handleDeleteSection = async () => {
    if (!deleteSectionId) return;

    setIsDeleting(true);
    try {
      await apiFetch(`/items/${deleteSectionId}`, {
        method: 'DELETE',
      });
      setIsDeleteOpen(false);
      loadSections();
      if (location.pathname.includes(deleteSectionId)) {
        navigate('/admin/processes');
      }
    } catch (err) {
      alert('Error al eliminar la sección');
    } finally {
      setIsDeleting(false);
    }
  };

  const roleHierarchy: Record<string, number> = { ADMIN: 2, EDITOR: 1, VISITANTE: 0 };
  const userLevel = roleHierarchy[user?.role ?? ''] ?? 0;

  const regularItems = navItems.filter(
    (item) => userLevel >= (roleHierarchy[item.requiredRole] ?? 0)
  );

  const dropdownChildren = sigSections.filter(
    (child) => userLevel >= (roleHierarchy[child.requiredRole] ?? 0)
  );

  function isItemActive(path: string | undefined) {
    if (!path) return false;
    if (path === '/') return location.pathname === '/';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  }

  function isDropdownItemActive(path: string) {
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  }

  function isAnyChildActiveDropdown() {
    return dropdownChildren.some((child) => isDropdownItemActive(child.path));
  }

  async function handleLogout() {
    await logout();
    navigate('/auth');
  }

  const roleLabel: Record<string, string> = { ADMIN: 'Administrador', EDITOR: 'Editor', VISITANTE: 'Visitante' };
  const initials = user?.name
    ? user.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
    : (user?.email?.[0]?.toUpperCase() ?? '?');

  return (
    <TooltipProvider>
      <SidebarProvider>
        <Sidebar>
          <SidebarHeader className="p-4">
            <Link to="/admin" className="text-lg font-semibold"> Administración </Link>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Módulos</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {regularItems.map((item) => (
                    <SidebarMenuItem key={item.label}>
                      <SidebarMenuButton asChild isActive={isItemActive(item.path)} tooltip={item.label}>
                        <Link to={item.path!}> <item.icon /> <span>{item.label}</span> </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}

                  <div className="my-2 border-t" />
                  
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={isAnyChildActiveDropdown()}
                      tooltip="Gestión Integral"
                      onClick={() => setDropdownOpen(!dropdownOpen)}
                      className="cursor-pointer"
                    >
                      <IconSettings />
                      <span className="flex-1">Gestión Integral</span>
                      {dropdownOpen ? <IconChevronDown size={16} /> : <IconChevronRight size={16} />}
                    </SidebarMenuButton>
                    
                    {/* Botoncito para añadir sección */}
                    <SidebarMenuAction 
                      onClick={() => setIsCreateOpen(true)}
                      title="Nueva Sección"
                    >
                      <IconPlus size={14} />
                    </SidebarMenuAction>

                    {dropdownOpen && dropdownChildren.length > 0 &&
                      dropdownChildren.map((child) => (
                        <SidebarMenuItem key={child.path} className="ml-4 relative group/item">
                          <SidebarMenuButton asChild isActive={isDropdownItemActive(child.path)} tooltip={child.label}>
                            {child.url ? (
                              <a href={child.url} className="pr-12 truncate block"> <child.icon size={18} className="shrink-0" /> <span className="truncate">{child.label}</span> </a>
                            ) : (
                              <Link to={child.path} className="pr-12 truncate block"> <child.icon size={18} className="shrink-0" /> <span className="truncate">{child.label}</span> </Link>
                            )}
                          </SidebarMenuButton>
                          <div className="absolute right-2 top-0 flex h-full items-center gap-1 opacity-0 group-hover/item:opacity-100 transition-opacity">
                            <button
                              onClick={(e) => { e.preventDefault(); e.stopPropagation(); openEditSectionModal(child); }}
                              className="text-muted-foreground hover:text-primary p-1 rounded hover:bg-muted"
                              title="Editar"
                            >
                              <IconEdit size={14} />
                            </button>
                            <button
                              onClick={(e) => { e.preventDefault(); e.stopPropagation(); openDeleteSectionModal(child); }}
                              className="text-muted-foreground hover:text-destructive p-1 rounded hover:bg-muted"
                              title="Eliminar"
                            >
                              <IconTrash size={14} />
                            </button>
                          </div>
                        </SidebarMenuItem>
                      ))}
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          
          <SidebarFooter className="border-t p-3">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-semibold">
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-medium leading-none"> {user?.name ?? user?.email} </p>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-light"> {roleLabel[user?.role ?? ''] ?? user?.role} </div>
              </div>
              <Button variant="ghost" size="icon" onClick={handleLogout} title="Cerrar sesión" className="shrink-0">
                <IconLogout size={18} />
              </Button>
            </div>
          </SidebarFooter>
        </Sidebar>

        <SidebarInset>
          <header className="flex h-12 items-center gap-2 border-b px-4">
            <SidebarTrigger />
          </header>
          <main className="flex-1 p-4 md:p-6">
            <Outlet />
          </main>
        </SidebarInset>
      </SidebarProvider>

      {/* Modal para crear sección */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva Sección para Gestión Integral</DialogTitle>
            <DialogDescription>
              Introduce el nombre de la nueva sección que deseas añadir.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSection}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Nombre de la sección</Label>
                <Input
                  id="name"
                  value={newSectionTitle}
                  onChange={(e) => setNewSectionTitle(e.target.value)}
                  placeholder="Ej: Mapas de procesos"
                  autoFocus
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="url">URL (opcional)</Label>
                <Input
                  id="url"
                  type="url"
                  value={newSectionUrl}
                  onChange={(e) => setNewSectionUrl(e.target.value)}
                  placeholder="https://ejemplo.com"
                />
                <p className="text-xs text-muted-foreground">
                  Si se indica, la sección redirigirá a esta URL en lugar de abrir la página interna.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting || !newSectionTitle}>
                {isSubmitting ? 'Creando...' : 'Crear Sección'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal para editar sección */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Sección</DialogTitle>
            <DialogDescription>
              Modifica el nombre de la sección actual.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSection}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-name">Nombre de la sección</Label>
                <Input
                  id="edit-name"
                  value={editSectionTitle}
                  onChange={(e) => setEditSectionTitle(e.target.value)}
                  placeholder="Ej: Mapas de procesos"
                  autoFocus
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-url">URL (opcional)</Label>
                <Input
                  id="edit-url"
                  type="url"
                  value={editSectionUrl}
                  onChange={(e) => setEditSectionUrl(e.target.value)}
                  placeholder="https://ejemplo.com"
                />
                <p className="text-xs text-muted-foreground">
                  Si se indica, la sección redirigirá a esta URL en lugar de abrir la página interna.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isEditing || !editSectionTitle}>
                {isEditing ? 'Guardando...' : 'Guardar Cambios'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal para eliminar sección */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar Sección</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar la sección <span className="font-semibold text-foreground">{deleteSectionName}</span>?
              <br className="my-2" />
              Esta acción no se puede deshacer. Todo el contenido asociado a esta sección se perderá.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => setIsDeleteOpen(false)} disabled={isDeleting}>
              Cancelar
            </Button>
            <Button type="button" variant="destructive" onClick={handleDeleteSection} disabled={isDeleting}>
              {isDeleting ? 'Eliminando...' : 'Eliminar Sección'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}
