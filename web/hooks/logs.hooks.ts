import type { ListLogsOptions } from '@freecrawl/contracts/logs';
import { useSuspenseQuery } from '@tanstack/react-query';
import { listLogsQueryOptionsClient } from '@/query/logs-query.client';

/**
 * Suspense-friendly
 */
export const useSuspenseListLogs = (params: ListLogsOptions) =>
  useSuspenseQuery(listLogsQueryOptionsClient(params));
