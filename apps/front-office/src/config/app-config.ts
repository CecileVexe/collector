import { loadRuntimeConfig, type OidcClientConfig } from '@collector/web-kit';

export interface AppConfig extends OidcClientConfig {
  catalogueUrl: string;
  notificationUrl: string;
}

export const loadConfig = () => loadRuntimeConfig<AppConfig>();
