'use client';

import { resolveListLogsOptions } from '@freecrawl/contracts';
import { Suspense, useState } from 'react';
import ActivityLogsDataGrid from '@/components/logs/logs-data-grid';
import { ActivityLogsSkeleton } from '@/components/logs/logs-data-grid-skeleton';
import { LogsPageHeader } from '@/components/logs/logs-page-header';
import { PageContainer } from '@/components/page-elements';
import { LogsProvider } from '@/contexts/logs-provider';

export default function LogsPage() {
  const [initialDateRange] = useState(() => {
    const { startDate, endDate } = resolveListLogsOptions();
    return { startDate: startDate as string, endDate: endDate as string };
  });

  return (
    <>
      <LogsPageHeader />
      <PageContainer>
        <LogsProvider initialDateRange={initialDateRange}>
          <Suspense fallback={<ActivityLogsSkeleton />}>
            <ActivityLogsDataGrid />
          </Suspense>
        </LogsProvider>
      </PageContainer>
    </>
  );
}
