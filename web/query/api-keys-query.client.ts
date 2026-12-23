import { queryOptions } from '@tanstack/react-query';
import { baseQueryOptions } from './query.client';
import { userQueryKeys } from './query-keys';
import { appFetch } from './session.client';

export interface ApiKey {
  id: string;
  name: string | null;
  /** First characters of the key, to tell keys apart. */
  start: string;
  enabled: boolean;
  expiresAt: Date | null;
  lastRequest: Date | null;
}

type ApiKeyJson = Omit<ApiKey, 'expiresAt' | 'lastRequest'> & {
  expiresAt: string | null;
  lastRequest: string | null;
};

async function request<T>(path: string, method = 'GET', body?: unknown) {
  const response = await appFetch(`/app/api/keys${path}`, {
    method,
    ...(body !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  const json = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(json?.error ?? `Request failed (${response.status})`);
  }
  return json as T;
}

const toDate = (value: string | null) => (value ? new Date(value) : null);

export const apiKeysQueryOptionsClient = () =>
  queryOptions({
    queryKey: userQueryKeys.apiKeys,
    queryFn: async (): Promise<ApiKey[]> => {
      const keys = await request<ApiKeyJson[]>('');
      return keys.map((key) => ({
        ...key,
        expiresAt: toDate(key.expiresAt),
        lastRequest: toDate(key.lastRequest),
      }));
    },
    ...baseQueryOptions,
    refetchOnMount: true,
  });

/** `expiresIn` is in seconds. Without it the key does not expire. */
export const createApiKey = (input: { name?: string; expiresIn?: number }) =>
  request<{ id: string; key: string }>('', 'POST', input);

export const updateApiKey = ({
  keyId,
  ...changes
}: {
  keyId: string;
  name?: string;
  enabled?: boolean;
}) => request<{ id: string }>(`/${keyId}`, 'PATCH', changes);

export const deleteApiKey = (keyId: string) =>
  request<{ id: string }>(`/${keyId}`, 'DELETE');
