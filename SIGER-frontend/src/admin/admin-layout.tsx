import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '@/hooks/useAuth';
import {
  IconFileText,
  IconUsers,
  IconLogout,
  IconTarget,
  IconClipboardText,
  IconSettings,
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
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { ComputerIcon } from 'lucide-react';

const navItems = [
  {
    label: 'Configuración de procesos',
    path: '/admin/processes',
    icon: IconFileText,
    requiredRole: 'EDITOR' as const,
  },

  {
    label: 'Gestión Integral',
    path: '/admin/sig-management/scope',
    icon: IconSettings,
    requiredRole: 'EDITOR' as const,
  },

  {
    label: 'Alcance',
    path: '/admin/sig-management/scope',
    icon: IconTarget,
    requiredRole: 'EDITOR' as const,
  },

  {
    label: 'Políticas del SIG',
    path: '/admin/sig-management/policy',
    icon: IconClipboardText,
    requiredRole: 'EDITOR' as const,
  },

  {
    label: 'Gestión de usuarios',
    path: '/admin/users',
    icon: IconUsers,
    requiredRole: 'ADMIN' as const,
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

  const roleHierarchy: Record<string, number> = { ADMIN: 2, EDITOR: 1 };
  const userLevel = roleHierarchy[user?.role ?? ''] ?? 0;
  const visibleItems = navItems.filter(
    (item) => userLevel >= (roleHierarchy[item.requiredRole] ?? 0),
  );

  function isItemActive(path: string) {
    if (path === '/') {
      return location.pathname === '/';
    }

    return (
      location.pathname === path || location.pathname.startsWith(`${path}/`)
    );
  }

  async function handleLogout() {
    await logout();
    navigate('/auth');
  }

  const roleLabel: Record<string, string> = {
    ADMIN: 'Administrador',
    EDITOR: 'Editor',
  };
  const initials = user?.name
    ? user.name
        .split(' ')
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : (user?.email?.[0]?.toUpperCase() ?? '?');

  return (
    <TooltipProvider>
      <SidebarProvider>
        <Sidebar>
          <SidebarHeader className="p-4">
            <Link to="/admin" className="text-lg font-semibold">
              Administración
            </Link>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Módulos</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleItems.map((item) => (
                    <SidebarMenuItem key={item.path}>
                      <SidebarMenuButton
                        asChild
                        isActive={isItemActive(item.path)}
                        tooltip={item.label}
                      >
                        <Link to={item.path}>
                          <item.icon />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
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
                <p className="truncate text-sm font-medium leading-none">
                  {user?.name ?? user?.email}
                </p>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-light">
                  {roleLabel[user?.role ?? ''] ?? user?.role}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                title="Cerrar sesión"
                className="shrink-0"
              >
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
    </TooltipProvider>
  );
}
