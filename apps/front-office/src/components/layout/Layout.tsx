import { useAuth } from 'react-oidc-context';
import { NavLink, Outlet } from 'react-router';
import { AuthButton, ErrorMessage } from '@collector/web-kit';

export function Layout() {
  const auth = useAuth();
  return (
    <>
      <header>
        <h1>Collector</h1>
        <AuthButton />
      </header>
      <nav>
        <NavLink to="/" end>
          Catalogue
        </NavLink>
        {auth.isAuthenticated && <NavLink to="/vendre">Vendre</NavLink>}
        {auth.isAuthenticated && <NavLink to="/notifications">Mes notifications</NavLink>}
      </nav>
      <main>
        <ErrorMessage error={auth.error} />
        <Outlet />
      </main>
    </>
  );
}
