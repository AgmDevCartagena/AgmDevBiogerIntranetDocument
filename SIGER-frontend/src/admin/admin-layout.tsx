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
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    </TooltipProvider>
  );
}
