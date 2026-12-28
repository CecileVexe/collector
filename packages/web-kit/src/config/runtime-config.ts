import { createContext, useContext, type Context } from 'react';

export interface OidcClientConfig {
  oidcAuthority: string;
  oidcClientId: string;
}

export async function loadRuntimeConfig<T extends OidcClientConfig>(): Promise<T> {
  const response = await fetch('/config.json', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Configuration introuvable (/config.json)');
  }
  return (await response.json()) as T;
}

export function createConfigContext<T extends OidcClientConfig>() {
  const ConfigContext: Context<T | null> = createContext<T | null>(null);
  function useConfig(): T {
    const config = useContext(ConfigContext);
    if (!config) {
      throw new Error('useConfig doit être utilisé sous ConfigContext');
    }
    return config;
  }
  return { ConfigContext, useConfig };
}
