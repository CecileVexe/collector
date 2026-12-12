import { createConfigContext } from '@collector/web-kit';
import type { AppConfig } from './app-config';

export const { ConfigContext, useConfig } = createConfigContext<AppConfig>();
