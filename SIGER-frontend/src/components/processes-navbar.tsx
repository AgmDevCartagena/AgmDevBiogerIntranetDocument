import { Link, useLocation } from 'react-router';
import { cn } from '@/lib/utils';

interface NavItem {
  label: string;
  path: string;
}

const navItems: NavItem[] = [
  { label: 'Gestión Integral', path: '/processes/gestion-integral' },
  { label: 'Mapa de Procesos', path: '/pages/process-map' },
  { label: 'Objetivos del SGI', path: '/processes/objetivos-del-sgi' },
  { label: 'Políticas del SGI', path: '/processes/politicas-del-sgi' },
];

export function ProcessesNavbar() {
  const location = useLocation();

  return (
    <nav className="flex justify-center gap-6 flex-wrap border-b bg-card px-4 py-4">
      <div className="w-full flex items-center justify-center">
        <img className="h-36 aspect-video " src="/logo-siger.png" />
      </div>
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              'text-sm font-medium transition-colors',
              isActive
                ? 'text-foreground border-b-2 border-primary pb-1'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
