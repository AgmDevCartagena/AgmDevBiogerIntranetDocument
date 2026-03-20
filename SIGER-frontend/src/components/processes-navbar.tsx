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
    <nav className="flex justify-center gap-6 flex-wrap relative border-b bg-card">
      <div className="w-full flex items-center justify-center">
        <img className="w-full " src="/banner.svg" />
      </div>
      <ul className="flex justify-center gap-6 flex-wrap absolute bottom-0">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'font-medium transition-colors bg-[oklch(0.28_0.03_234.95)] text-primary rounded-t-md px-3 py-2',
                isActive
                  ? 'text-primary border-b-4 border-primary'
                  : ' hover:text-primary',
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </ul>
    </nav>
  );
}
