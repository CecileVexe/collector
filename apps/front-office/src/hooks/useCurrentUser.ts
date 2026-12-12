import { useAuth } from 'react-oidc-context';

export interface CurrentUser {
  id: string;
  username?: string;
}

export function useCurrentUser(): CurrentUser | undefined {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated || !user) {
    return undefined;
  }
  return { id: user.profile.sub, username: user.profile.preferred_username };
}
