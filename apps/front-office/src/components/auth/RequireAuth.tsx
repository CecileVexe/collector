import type { ReactNode } from 'react';
import { useAuth } from 'react-oidc-context';
import { Loader } from '@collector/web-kit';

export function RequireAuth({ children }: { children: ReactNode }) {
  const auth = useAuth();
  if (auth.isLoading) {
    return <Loader />;
  }
  if (!auth.isAuthenticated) {
    return (
      <div className="card">
        <p>Connectez-vous pour accéder à cette page.</p>
        <button className="primary" onClick={() => void auth.signinRedirect()}>
          Se connecter
        </button>
      </div>
    );
  }
  return children;
}
