import { loadRuntimeConfig, type OidcClientConfig } from '@collector/web-kit';

export interface AppConfig extends OidcClientConfig {
  catalogueUrl: string;
  fraudUrl: string;
}

export const loadConfig = () => loadRuntimeConfig<AppConfig>();
