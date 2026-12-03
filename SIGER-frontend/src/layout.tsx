import { Outlet } from 'react-router';
import { Link, useNavigate } from 'react-router';
import { SidebarInset } from './components/ui/sidebar';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbLink,
  BreadcrumbSeparator,
} from './components/ui/breadcrumb';
import { useBreadcrumb, BreadcrumbProvider } from './context/BreadcrumbContext';
import { ProcessesNavbar } from './components/processes-navbar';
import { ChevronRight, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuth } from './hooks/useAuth';

function LayoutContent() {
  const { breadcrumbs } = useBreadcrumb();
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/auth');
  }

  return (
    <>
      <ProcessesNavbar />

      <SidebarInset>
        <header className="flex bg-secondary h-16 shrink-0 items-center justify-end gap-4 md:justify-around border-b px-4">
          <Breadcrumb className="hidden md:flex">
            <BreadcrumbList>
              {breadcrumbs.map((item, index) => (
                <BreadcrumbItem
                  className="text-lg font-semibold text-white"
                  key={item.path}
                >
                  {index === breadcrumbs.length - 1 ? (
                    <BreadcrumbPage className="text-white">
                      {item.label}
                    </BreadcrumbPage>
                  ) : (
                    <>
                      <BreadcrumbLink asChild>
                        <Link className="text-white" to={item.path}>
                          {item.label}
                        </Link>
                      </BreadcrumbLink>
                      <BreadcrumbSeparator />
                    </>
                  )}
                </BreadcrumbItem>
              ))}
            </BreadcrumbList>
          </Breadcrumb>

          <div className="flex items-center gap-4">
            {!loading &&
              (user ? (
                <div className="flex items-center gap-3 text-white">
                  {user.role !== 'VISITANTE' && (
                    <Link
                      to="/admin"
                      className="flex items-center gap-1 text-sm font-medium hover:underline"
                    >
                      <LayoutDashboard size={16} />
                      <span className="hidden sm:inline">Dashboard</span>
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-1 text-sm hover:underline"
                    title="Cerrar sesión"
                  >
                    <LogOut size={16} />
                    <span className="hidden sm:inline">Salir</span>
                  </button>
                </div>
              ) : (
                <Link
                  to="/auth"
                  className="rounded-md px-2 py-1 font-medium text-white transition-all duration-200 hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <span className="flex gap-0.5 items-center text-lg group text-white">
                    Acceder
                    <ChevronRight
                      className="ml-1 group-hover:translate-x-1 transition-transform"
                      size={16}
                    />
                  </span>
                </Link>
              ))}
          </div>
        </header>
        <main
          className="flex min-h-[calc(100svh-4rem)] flex-col p-4 md:p-6"
          style={{
            backgroundImage: "url('/fondo.svg')",
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            backgroundAttachment: 'fixed',
          }}
        >
          <Outlet />
        </main>
      </SidebarInset>
    </>
  );
}

function Layout() {
  return (
    <BreadcrumbProvider>
      <LayoutContent />
    </BreadcrumbProvider>
  );
}

export default Layout;
