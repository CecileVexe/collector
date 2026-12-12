import { useAuth } from 'react-oidc-context';

export function AuthButton() {
  const auth = useAuth();
  if (auth.isLoading) {
    return null;
  }
  if (!auth.isAuthenticated) {
    return <button onClick={() => void auth.signinRedirect()}>Se connecter</button>;
  }
  return (
    <>
      <span>{auth.user?.profile.preferred_username}</span>
      <button onClick={() => void auth.signoutRedirect()}>Se déconnecter</button>
    </>
  );
}
