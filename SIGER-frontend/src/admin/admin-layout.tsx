import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '@/hooks/useAuth';
import {
  IconFileText,
  IconUsers,
  IconLogout,
  IconTarget,
  IconClipboardText,
  IconSettings,
  IconChevronDown,
  IconChevronRight,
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
import path from 'path';
import { iconLibraries } from 'shadcn/icons';

const navItems = [
  {
    label: 'Configuración de procesos',
    path: '/admin/processes',
    icon: IconFileText,
    requiredRole: 'EDITOR' as const,
  },
  {
    label: 'Gestión Integral',
    icon: IconSettings,
    requiredRole: 'EDITOR' as const,
    isDropdown: true,
    children: [
      {
        label: 'Gestión Integral',
        path: '/admin/sig-management/objective',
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
    ],
  },
  {
    label: 'Gestión de usuarios',
    path: '/admin/users',
    icon: IconUsers,
    requiredRole: 'ADMIN' as const,
  },
  {
    label: 'Política Integral',
    path: '/admin/politicas-del-sgi',
    icon: IconClipboardText,
    requiredRole: 'EDITOR' as const,
  },
  {
    label: 'Objetivos del SIG',
    path: '/admin/objetivos-del-sgi',
    icon: IconTarget,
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

  const roleHierarchy: Record<string, number> = { ADMIN: 2, EDITOR: 1 };
  const userLevel = roleHierarchy[user?.role ?? ''] ?? 0;

  const regularItems = navItems.filter(
    (item) =>
      userLevel >= (roleHierarchy[item.requiredRole] ?? 0) &&
      !('isDropdown' in item && item.isDropdown) &&
      'path' in item &&
      item.path,
  ) as ((typeof navItems)[0] & { path: string })[];

  const dropdownItem = navItems.find(
    (item) =>
      'isDropdown' in item &&
      item.isDropdown &&
      userLevel >= (roleHierarchy[item.requiredRole] ?? 0),
  ) as
    | ((typeof navItems)[0] & { isDropdown: true; children: typeof navItems })
    | undefined;

  const dropdownChildren =
    dropdownItem?.children?.filter(
      (child) => userLevel >= (roleHierarchy[child.requiredRole] ?? 0),
    ) ?? [];

  function isItemActive(path: string) {
    if (path === '/') {
      return location.pathname === '/';
    }
    return (
      location.pathname === path || location.pathname.startsWith(`${path}/`)
    );
  }

  function isDropdownItemActive(path: string) {
    return (
      location.pathname === path || location.pathname.startsWith(`${path}/`)
    );
  }

  function isAnyChildActiveDropdown() {
    return dropdownChildren.some((child) => isDropdownItemActive(child.path));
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
                  {regularItems.map((item) => (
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

                  {dropdownItem && dropdownChildren.length > 0 && (
                    <>
                      <div className="my-2 border-t" />
                      <SidebarMenuItem>
                        <SidebarMenuButton
                          asChild
                          isActive={isAnyChildActiveDropdown()}
                          tooltip={dropdownItem.label}
                          onClick={() => setDropdownOpen(!dropdownOpen)}
                          className="cursor-pointer"
                        >
                          <button className="flex w-full items-center">
                            <dropdownItem.icon />
                            <span className="flex-1">{dropdownItem.label}</span>
                            {dropdownOpen ? (
                              <IconChevronDown size={16} />
                            ) : (
                              <IconChevronRight size={16} />
                            )}
                          </button>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                      {dropdownOpen &&
                        dropdownChildren.map((child) => (
                          <SidebarMenuItem key={child.path}>
                            <SidebarMenuButton
                              asChild
                              isActive={isDropdownItemActive(child.path)}
                              tooltip={child.label}
                              className="ml-4"
                            >
                              <Link to={child.path}>
                                <child.icon />
                                <span>{child.label}</span>
                              </Link>
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                        ))}
                    </>
                  )}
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
