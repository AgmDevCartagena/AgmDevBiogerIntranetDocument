import { LoginForm } from '@/components/login-form';
import { Navigate } from 'react-router';
import { useAuth } from '@/hooks/useAuth';

function AuthPage() {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (user) return <Navigate to={user.role === 'VISITANTE' ? '/pages/process-map' : '/admin'} replace />;

  return (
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
          src="/logo-gandynamic.svg"
          alt="GAN DYNAMIC, alquiler de maquinaria"
          className="mx-auto mb-8 w-72 max-w-full"
        />
        <LoginForm />
      </div>
    </div>
  );
}

export default AuthPage;
