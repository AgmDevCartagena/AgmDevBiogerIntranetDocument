import { LoginForm } from '@/components/login-form';
import { IconChevronLeft } from '@tabler/icons-react';
import { Link, Navigate } from 'react-router';
import { useAuth } from '@/hooks/useAuth';

function AuthPage() {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (user) return <Navigate to={user.role === 'VISITANTE' ? '/pages/process-map' : '/admin'} replace />;

  return (
    <>
      <Link
        to="https://biogersaesp.com/"
        className="flex ms-3 mt-3 flex-row gap-1.5 group absolute left-3 items-center"
      >
        <IconChevronLeft className="group-hover:-translate-x-1 transition-transform" />
        <span className="text-lg font-medium">Volver</span>
      </Link>
      <div
        className="flex min-h-svh w-full items-center justify-center p-6 md:p-10"
        style={{
          backgroundImage: "url('/fondo.svg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <div className="w-full max-w-sm">
          <img
            src="/logo-siger.png"
            alt="Logo Siger"
            className="mx-auto mb-6 mask-radial-at-center mask-radial-from-25% aspect-video mask-radial-from-black mask-radial-to-transparent"
          />
          <LoginForm />
        </div>
      </div>
    </>
  );
}

export default AuthPage;
