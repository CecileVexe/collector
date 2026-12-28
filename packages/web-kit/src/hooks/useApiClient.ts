import { useMemo } from 'react';
import { useAuth } from 'react-oidc-context';
import { createHttpClient, type HttpClient } from '../services/http-client.ts';

export function useApiClient(baseUrl: string): HttpClient {
  const token = useAuth().user?.access_token;
  return useMemo(() => createHttpClient(baseUrl, () => token), [baseUrl, token]);
}
