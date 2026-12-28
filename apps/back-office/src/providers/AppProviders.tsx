import type { ReactNode } from 'react';
import { OidcProviders } from '@collector/web-kit';
import type { AppConfig } from '@/config/app-config';
import { ConfigContext } from '@/config/config-context';
import { queryClient } from './query-client';

export function AppProviders({ config, children }: { config: AppConfig; children: ReactNode }) {
  return (
    <ConfigContext.Provider value={config}>
      <OidcProviders config={config} queryClient={queryClient}>
        {children}
      </OidcProviders>
    </ConfigContext.Provider>
  );
}
