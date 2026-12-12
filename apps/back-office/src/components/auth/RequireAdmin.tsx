import type { ReactNode } from 'react';
import { useAuth } from 'react-oidc-context';
import { Loader } from '@collector/web-kit';

export const ADMIN_ROLE = 'admin';

function hasAdminRole(accessToken: string | undefined): boolean {
  if (!accessToken) {
    return false;
  }
  const payload = JSON.parse(atob(accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as {
    realm_access?: { roles?: string[] };
  };
  return payload.realm_access?.roles?.includes(ADMIN_ROLE) ?? false;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const auth = useAuth();
  if (auth.isLoading) {
    return <Loader />;
  }
  if (!auth.isAuthenticated) {
    return (
      <div className="card">
        <p>Espace réservé aux administrateurs.</p>
        <button className="primary" onClick={() => void auth.signinRedirect()}>
          Se connecter
        </button>
      </div>
    );
  }
  if (!hasAdminRole(auth.user?.access_token)) {
    return <p className="error">Accès refusé : rôle administrateur requis.</p>;
  }
  return children;
}
