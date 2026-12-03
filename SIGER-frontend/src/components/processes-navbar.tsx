import { Link, useLocation } from 'react-router';
import { cn } from '@/lib/utils';

interface NavItem {
  label: string;
  path: string;
}

const navItems: NavItem[] = [
  { label: 'Gestión Integral', path: '/processes/gestion-integral' },
  { label: 'Mapa de Procesos', path: '/pages/process-map' },
  { label: 'Objetivos del SIG', path: '/processes/objetivos-del-sig' },
  { label: 'Política Integral', path: '/processes/politicas-del-sig' },
];

function CornerStripes({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 120"
      className={cn('pointer-events-none absolute w-[16%]', className)}
      aria-hidden="true"
    >
      <path className="fill-secondary" d="M0 0H78L0 78Z" />
      <path className="fill-primary" d="M84 0H132L12 120H0V84Z" />
      <path className="fill-white/80" d="M138 0H162L42 120H18Z" />
    </svg>
  );
}

export function ProcessesNavbar() {
  const location = useLocation();

  return (
    <nav className="relative bg-card">
      <div className="relative flex min-h-48 w-full items-center overflow-hidden bg-[url('/banner.webp')] bg-cover bg-[position:right_center] md:aspect-[1536/460] md:max-h-[420px]">
        <div className="absolute inset-0 bg-linear-to-r from-white from-25% via-white/75 via-45% to-transparent to-65%" />
        <CornerStripes className="top-0 left-0 hidden md:block" />
        <CornerStripes className="right-0 bottom-0 hidden rotate-180 md:block" />

        <div className="relative w-3/5 px-6 py-5 md:w-auto md:pb-12 md:pl-[10%]">
          <img
            src="/logo-gandynamic.svg"
            alt="GAN DYNAMIC, alquiler de maquinaria"
            className="w-40 md:w-[clamp(11rem,22vw,20rem)]"
          />
          <p className="mt-3 text-lg leading-tight font-bold text-secondary md:text-[clamp(1.25rem,2.3vw,2rem)]">
            Sistema Integrado de Gestión
          </p>
          <p className="text-sm text-muted-foreground md:text-[clamp(0.875rem,1.5vw,1.25rem)]">
            Transporte de carga y alquiler de maquinaria
          </p>
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-1 p-1 md:absolute md:inset-x-0 md:bottom-0 md:flex md:items-end md:justify-center md:px-4 md:py-0">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <li key={item.path}>
              <Link
                to={item.path}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'block rounded-md px-3 py-2 text-center text-sm font-semibold transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:rounded-t-lg md:rounded-b-none md:px-5',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-foreground hover:bg-white',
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
