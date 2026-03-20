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
    <nav className="relative border-b bg-card">
      <div className="w-full">
        <img className="block w-full" src="/banner.svg" alt="" />
      </div>
      <ul className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-1 px-4 pb-0">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <li key={item.path}>
              <Link
                to={item.path}
                className={cn(
                  'inline-block rounded-t-lg px-5 py-2 text-sm font-semibold tracking-wide transition-all duration-200',
                  'backdrop-blur-sm border border-b-0 border-white/20',
                  isActive
                    ? 'bg-card text-foreground shadow-sm'
                    : 'bg-black/40 text-white/90 hover:bg-black/55 hover:text-white',
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
