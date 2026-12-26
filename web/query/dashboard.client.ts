import {
  type QueryKey,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { appFetch } from './session.client';

/** The dashboard's data, from /app/api. */

interface Count {
  ok: number;
  errors: number;
}

export interface ApiKey {
  id: string;
  name: string | null;
  /** First characters of the key, to tell keys apart. */
  start: string;
  enabled: boolean;
  expiresAt: string | null;
  lastRequest: string | null;
  /** False for keys made before they were stored encrypted. */
  copyable: boolean;
  usage30d: Count;
}

export interface Usage {
  days: (Count & { day: string })[];
  tools: (Count & { id: string })[];
  clients: (Count & { id: string })[];
}

export interface Source {
  name: string;
  title: string;
  description: string;
  note?: string;
  tools: string[];
  available: boolean;
}

export interface SourceTest {
  ok: boolean;
  detail: string;
  ms: number;
}

interface Meta {
  tools: { name: string; description: string }[];
  activityLogs: boolean;
}

async function api<T>(path: string, method = 'GET', body?: unknown) {
  const response = await appFetch(`/app/api${path}`, {
    method,
    ...(body !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  const json = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(json?.error ?? `The server answered ${response.status}`);
  }
  return json as T;
}

const KEYS = ['api-keys'];
const SESSIONS = ['sessions'];

export const useApiKeys = () =>
  useQuery({
    queryKey: KEYS,
    queryFn: () => api<ApiKey[]>('/keys'),
    refetchOnMount: 'always',
  });

export const useUsage = (days: number, client: string) =>
  useQuery({
    queryKey: ['usage', days, client],
    queryFn: () =>
      api<Usage>(
        `/usage?${new URLSearchParams({ days: `${days}`, ...(client && { client }) })}`,
      ),
    refetchOnMount: 'always',
  });

export const useSources = () =>
  useQuery({
    queryKey: ['sources'],
    queryFn: () => api<Source[]>('/sources'),
  });

export const useMeta = () =>
  useQuery({ queryKey: ['meta'], queryFn: () => api<Meta>('/meta') });

export const useSessions = () =>
  useQuery({
    queryKey: SESSIONS,
    queryFn: () => api<{ createdAt: string; current: boolean }[]>('/sessions'),
    refetchOnMount: 'always',
  });

export const testSource = (name: string) =>
  api<SourceTest>(`/sources/${name}/test`, 'POST');

export const revealKey = (id: string) =>
  api<{ key: string }>(`/keys/${id}/token`).then(({ key }) => key);

/** A change that loads `queryKey` again and shows why it failed. */
function useChange<In, Out>(
  queryKey: QueryKey,
  mutationFn: (input: In) => Promise<Out>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onError: (error) => toast.error(error.message),
  });
}

export const useCreateKey = () =>
  useChange(KEYS, (input: { name: string; expiresAt: string | null }) =>
    api<{ key: string }>('/keys', 'POST', input),
  );

export const useUpdateKey = () =>
  useChange(
    KEYS,
    ({
      id,
      ...changes
    }: {
      id: string;
      name?: string;
      enabled?: boolean;
      expiresAt?: string | null;
    }) => api(`/keys/${id}`, 'PATCH', changes),
  );

export const useRegenerateKey = () =>
  useChange(KEYS, (id: string) =>
    api<{ key: string }>(`/keys/${id}/regenerate`, 'POST'),
  );

export const useDeleteKey = () =>
  useChange(KEYS, (id: string) => api(`/keys/${id}`, 'DELETE'));

export const useEndOtherSessions = () =>
  useChange(SESSIONS, () => api('/sessions', 'DELETE'));
