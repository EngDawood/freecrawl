import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  type ApiKey,
  apiKeysQueryOptionsClient,
  createApiKey,
  deleteApiKey,
  updateApiKey,
} from '@/query/api-keys-query.client';
import { userQueryKeys } from '@/query/query-keys';
import { copyToClipboard } from '@/utils/clipboard';

export const useSuspenseApiKeys = () =>
  useSuspenseQuery(apiKeysQueryOptionsClient());

function useRefetchApiKeys() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.refetchQueries({
      queryKey: userQueryKeys.apiKeys,
      type: 'active',
    });
}

const toastError = (fallback: string) => (error: unknown) => {
  toast.error(error instanceof Error ? error.message : fallback);
};

export const useCreateApiKey = () => {
  const refetch = useRefetchApiKeys();

  return useMutation({
    mutationFn: createApiKey,
    onSuccess: async ({ key }) => {
      await refetch();
      toast.success(
        (await copyToClipboard(key))
          ? 'API key created and copied to clipboard!'
          : 'API key created successfully',
      );
    },
    onError: toastError('Failed to create API key'),
  });
};

/** Updates the table at once and rolls back when the request fails. */
export const useUpdateApiKey = () => {
  const queryClient = useQueryClient();
  const refetch = useRefetchApiKeys();

  return useMutation({
    mutationFn: updateApiKey,
    onMutate: async ({ keyId, ...changes }) => {
      await queryClient.cancelQueries({ queryKey: userQueryKeys.apiKeys });
      const previous = queryClient.getQueryData<ApiKey[]>(
        userQueryKeys.apiKeys,
      );
      queryClient.setQueryData<ApiKey[]>(userQueryKeys.apiKeys, (keys) =>
        keys?.map((key) => (key.id === keyId ? { ...key, ...changes } : key)),
      );
      return { previous };
    },
    onError: (error, _variables, context) => {
      queryClient.setQueryData(userQueryKeys.apiKeys, context?.previous);
      toastError('Failed to update API key')(error);
    },
    onSuccess: async () => {
      await refetch();
      toast.success('API key updated successfully');
    },
  });
};

export const useDeleteApiKey = () => {
  const refetch = useRefetchApiKeys();

  return useMutation({
    mutationFn: deleteApiKey,
    onSuccess: async () => {
      toast.success('API key deleted successfully');
      await refetch();
    },
    onError: toastError('Failed to delete API key'),
  });
};
