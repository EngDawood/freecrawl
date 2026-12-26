'use client';

import { Button } from '@freecrawl/ui/components/ui/button';
import { type UseMutationResult, useMutation } from '@tanstack/react-query';
import {
  type Source,
  type SourceTest,
  testSource,
  useSources,
} from '@/query/dashboard.client';
import { DashboardPage, Loaded, Section, StatusBadge } from './blocks';

export function SourcesPage() {
  const sources = useSources();
  return (
    <DashboardPage
      text="Where the tools get their pages from. A test makes a real request."
      title="Sources"
    >
      <Loaded query={sources}>
        {(all) => (
          <Section>
            <div className="divide-y">
              {all.map((source) => (
                <SourceRow key={source.name} source={source} />
              ))}
            </div>
          </Section>
        )}
      </Loaded>
    </DashboardPage>
  );
}

function SourceRow({ source }: { source: Source }) {
  const test = useMutation({ mutationFn: () => testSource(source.name) });
  return (
    <div className="grid gap-1.5 py-4 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-2">
        <span className="flex flex-wrap items-center gap-2">
          <strong>{source.title}</strong>
          {source.tools.map((tool) => (
            <StatusBadge key={tool}>
              <code className="font-mono">{tool}</code>
            </StatusBadge>
          ))}
        </span>
        {source.available ? (
          <Button
            disabled={test.isPending}
            onClick={() => test.mutate()}
            size="sm"
            variant="outline"
          >
            Test
          </Button>
        ) : (
          <StatusBadge>Off</StatusBadge>
        )}
      </div>
      <p className="text-muted-foreground">{source.description}</p>
      {source.note && (
        <p className="text-muted-foreground text-xs">{source.note}</p>
      )}
      {!source.available && (
        <p className="text-xs">
          Needs the <code className="font-mono">BROWSER</code> binding in{' '}
          <code className="font-mono">worker/wrangler.jsonc</code>, then a
          deploy.
        </p>
      )}
      <div
        className="wrap-anywhere flex flex-wrap items-center gap-2 text-muted-foreground text-xs empty:hidden"
        role="status"
      >
        <TestResult test={test} />
      </div>
    </div>
  );
}

function TestResult({
  test,
}: {
  test: UseMutationResult<SourceTest, Error, void>;
}) {
  if (test.isPending) {
    return 'Testing…';
  }
  if (test.isError) {
    return (
      <>
        <StatusBadge>Not tested</StatusBadge> {test.error.message}
      </>
    );
  }
  if (!test.data) {
    return null;
  }
  const { ok, detail, ms } = test.data;
  return ok ? (
    <>
      <StatusBadge tone="good">Working</StatusBadge>
      {detail} in {ms.toLocaleString('en-US')} ms
    </>
  ) : (
    <>
      <StatusBadge tone="bad">Failed</StatusBadge>
      {detail}
    </>
  );
}
