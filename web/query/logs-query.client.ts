import {
  type ExportResponseOptions,
  type ListLogsOptions,
  resolveListLogsOptions,
} from '@freecrawl/contracts';
import { queryOptions } from '@tanstack/react-query';
import { baseQueryOptions } from './query.client';
import { userQueryKeys } from './query-keys';
import { rpc } from './rpc.client';

export const listLogsQueryOptionsClient = (params?: ListLogsOptions) => {
  const resolved = resolveListLogsOptions(params);
  return queryOptions({
    queryKey: [...userQueryKeys.activityLogs, resolved],
    queryFn: () => rpc.logs.listLogs(resolved),
    ...baseQueryOptions,
    refetchOnMount: true,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
  });
};

export const exportLogResponse = (options: ExportResponseOptions) =>
  rpc.logs.exportResponse(options);
