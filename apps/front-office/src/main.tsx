import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { AppProviders } from '@/providers/AppProviders';
import { router } from '@/router';
import { loadConfig } from '@/config/app-config';
import '@/styles/index.css';

const config = await loadConfig();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders config={config}>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
