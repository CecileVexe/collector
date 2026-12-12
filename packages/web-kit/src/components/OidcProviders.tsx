import type { ReactNode } from 'react';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { AuthProvider } from 'react-oidc-context';
import type { OidcClientConfig } from '../config/runtime-config.ts';

interface OidcProvidersProps {
  config: OidcClientConfig;
  queryClient: QueryClient;
  children: ReactNode;
}

export function OidcProviders({ config, queryClient, children }: OidcProvidersProps) {
  return (
    <AuthProvider
      authority={config.oidcAuthority}
      client_id={config.oidcClientId}
      redirect_uri={`${window.location.origin}/`}
      post_logout_redirect_uri={`${window.location.origin}/`}
      scope="openid profile email"
      onSigninCallback={() => window.history.replaceState({}, document.title, window.location.pathname)}
    >
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </AuthProvider>
  );
}
