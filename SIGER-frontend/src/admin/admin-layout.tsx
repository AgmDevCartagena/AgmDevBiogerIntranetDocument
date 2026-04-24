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
    icon: IconPhoto,
    requiredRole: 'EDITOR' as const,
    isAction: true,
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
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Estado para el modal de carga de imágenes de carrusel
  const [isImageUploadOpen, setIsImageUploadOpen] = useState(false);
  const [allProcesses, setAllProcesses] = useState<any[]>([]);
  const [selectedProcessSlug, setSelectedProcessSlug] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [currentProcessImages, setCurrentProcessImages] = useState<any[]>([]);
  const [isLoadingImages, setIsLoadingImages] = useState(false);

  const loadSections = () => {
    apiFetch<any>('/processes/gestion-integral')
      .then((data) => {
        if (data) {
          setProcessId(data.id);
          if (data.items) {
            const items = data.items.map((item: any) => ({
              label: item.title,
              path: `/admin/sig-management/${item.slug}`,
              icon: IconFileCertificate,
              requiredRole: 'EDITOR' as const,
            }));
            setSigSections(items);
          }
        }
      })
      .catch((err) => console.error('Error cargando secciones SIG:', err));
  };

  const loadProcesses = () => {
    apiFetch<any[]>('/processes')
      .then(setAllProcesses)
      .catch((err) => console.error('Error cargando procesos:', err));
  };

  const loadCurrentProcessImages = (slug: string) => {
    if (!slug) {
      setCurrentProcessImages([]);
      return;
    }
    setIsLoadingImages(true);
    apiFetch<any[]>(`/images/processes/${slug}`)
      .then(setCurrentProcessImages)
      .catch((err) => console.error('Error cargando imágenes del proceso:', err))
      .finally(() => setIsLoadingImages(false));
  };

  useEffect(() => {
    loadSections();
    loadProcesses();
  }, []);

  useEffect(() => {
    loadCurrentProcessImages(selectedProcessSlug);
  }, [selectedProcessSlug]);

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
        }),
      });
      setNewSectionTitle('');
      setIsCreateOpen(false);
      loadSections(); // Recargar la lista
    } catch (err) {
      alert('Error al crear la sección');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUploadImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProcessSlug || !selectedImage) {
      alert('Por favor selecciona un proceso y una imagen');
      return;
    }

    setIsUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedImage);
      
      await apiFetch(`/images/processes/${selectedProcessSlug}`, {
        method: 'POST',
        body: formData,
      });
      
      setSelectedImage(null);
      const fileInput = document.getElementById('image') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
      
      loadCurrentProcessImages(selectedProcessSlug);
    } catch (err: any) {
      alert(`Error al subir la imagen: ${err.message}`);
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!confirm('¿Estás seguro de que deseas eliminar esta imagen del carrusel?')) return;
    
    try {
      await apiFetch(`/images/${imageId}`, { method: 'DELETE' });
      loadCurrentProcessImages(selectedProcessSlug);
    } catch (err: any) {
      alert(`Error al eliminar la imagen: ${err.message}`);
    }
  };

  const roleHierarchy: Record<string, number> = { ADMIN: 2, EDITOR: 1 };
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

  const roleLabel: Record<string, string> = { ADMIN: 'Administrador', EDITOR: 'Editor' };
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
                      {(item as any).isAction ? (
                        <SidebarMenuButton 
                          tooltip={item.label}
                          onClick={() => setIsImageUploadOpen(true)}
                          className="cursor-pointer"
                        >
                          <item.icon /> <span>{item.label}</span>
                        </SidebarMenuButton>
                      ) : (
                        <SidebarMenuButton asChild isActive={isItemActive(item.path)} tooltip={item.label}>
                          <Link to={item.path!}> <item.icon /> <span>{item.label}</span> </Link>
                        </SidebarMenuButton>
                      )}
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
                        <SidebarMenuItem key={child.path} className="ml-4">
                          <SidebarMenuButton asChild isActive={isDropdownItemActive(child.path)} tooltip={child.label}>
                            <Link to={child.path}> <child.icon size={18} /> <span>{child.label}</span> </Link>
                          </SidebarMenuButton>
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

      {/* Modal para cargar imágenes de carrusel */}
      <Dialog open={isImageUploadOpen} onOpenChange={setIsImageUploadOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Gestionar Carrusel de Imágenes</DialogTitle>
            <DialogDescription>
              Selecciona un proceso para ver sus imágenes actuales o añadir una nueva.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-6 py-4">
            <div className="grid gap-2">
              <Label htmlFor="process">Proceso</Label>
              <select
                id="process"
                value={selectedProcessSlug}
                onChange={(e) => setSelectedProcessSlug(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                required
              >
                <option value="">Selecciona un proceso</option>
                {allProcesses.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedProcessSlug && (
              <div className="space-y-4">
                <Label>Imágenes actuales</Label>
                {isLoadingImages ? (
                  <div className="flex justify-center py-8">
                    <IconLoader2 className="animate-spin text-muted-foreground" size={32} />
                  </div>
                ) : currentProcessImages.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-h-[300px] overflow-y-auto p-1">
                    {currentProcessImages.map((img) => (
                      <div key={img.id} className="group relative aspect-video overflow-hidden rounded-md border bg-muted">
                        <img 
                          src={apiUrl(`/images/${img.id}/view`)} 
                          alt={img.fileName}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 transition-opacity group-hover:opacity-100 flex items-center justify-center">
                          <Button 
                            variant="destructive" 
                            size="icon" 
                            className="h-8 w-8"
                            onClick={() => handleDeleteImage(img.id)}
                          >
                            <IconTrash size={16} />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-sm text-muted-foreground border border-dashed rounded-md">
                    No hay imágenes subidas para este proceso.
                  </div>
                )}

                <div className="pt-4 border-t">
                  <form onSubmit={handleUploadImage} className="grid gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="image">Añadir nueva imagen</Label>
                      <div className="flex gap-2">
                        <Input
                          id="image"
                          type="file"
                          accept="image/*"
                          onChange={(e) => setSelectedImage(e.target.files?.[0] || null)}
                          required
                          className="flex-1"
                        />
                        <Button type="submit" disabled={isUploadingImage || !selectedImage}>
                          {isUploadingImage ? <IconLoader2 className="animate-spin" size={18} /> : <IconPlus size={18} />}
                          <span className="ml-2">Subir</span>
                        </Button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsImageUploadOpen(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}
