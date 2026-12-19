import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getHomeRouteForRole, useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../types/auth';

export interface ProtectedRouteProps {
  allowedRoles: readonly UserRole[];
  children?: ReactNode;
  redirectTo?: string;
}

export function ProtectedRoute({
  allowedRoles,
  children,
  redirectTo = '/'
}: ProtectedRouteProps) {
  const { role, loading, authError } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-slate-800" />
          <p className="text-sm font-medium">Checking session...</p>
        </div>
      </div>
    );
  }

  if (!role) {
    const target = authError === 'account_removed' ? `${redirectTo}?error=account_removed` : redirectTo;
    return <Navigate to={target} replace state={{ from: location }} />;
  }

  if (!allowedRoles.includes(role)) {
    return <Navigate to={getHomeRouteForRole(role)} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
