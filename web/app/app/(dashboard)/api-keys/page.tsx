import { Suspense } from 'react';
import {
  ApiKeysPageClient,
  ApiKeysPageSkeleton,
} from '@/components/api-keys/api-keys-page-client';

export default function ApiKeysPage() {
  return (
    <Suspense fallback={<ApiKeysPageSkeleton />}>
      <ApiKeysPageClient />
    </Suspense>
  );
}
