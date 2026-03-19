import { Navigate } from 'react-router';
import { useAuth, type AuthUser } from '@/hooks/useAuth';

export function RequireAuth({
  roles,
  children,
}: {
  roles: AuthUser['role'][];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) return null;

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

export function RequireRole({
  role,
  children,
}: {
  role: AuthUser['role'];
  children: React.ReactNode;
}) {
  return <RequireAuth roles={[role]}>{children}</RequireAuth>;
}
