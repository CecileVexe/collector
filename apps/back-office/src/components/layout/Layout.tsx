import { useAuth } from 'react-oidc-context';
import { NavLink, Outlet } from 'react-router';
import { AuthButton, ErrorMessage } from '@collector/web-kit';
import { RequireAdmin } from '@/components/auth/RequireAdmin';

export function Layout() {
  const auth = useAuth();
  return (
    <>
      <header>
        <h1>Collector – Back office</h1>
        <AuthButton />
      </header>
      {auth.isAuthenticated && (
        <nav>
          <NavLink to="/alertes">Alertes anti-fraude</NavLink>
          <NavLink to="/categories">Catégories</NavLink>
          <NavLink to="/offres">Offres</NavLink>
        </nav>
      )}
      <main>
        <ErrorMessage error={auth.error} />
        <RequireAdmin>
          <Outlet />
        </RequireAdmin>
      </main>
    </>
  );
}
