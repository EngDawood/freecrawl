'use client';

import { Button } from '@freecrawl/ui/components/ui/button';
import { Skeleton } from '@freecrawl/ui/components/ui/skeleton';
import { cn } from '@freecrawl/ui/lib/utils';
import type { UseQueryResult } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { toast } from 'sonner';
import { PageContainer, PageHeader } from '@/components/page-elements';
import { copyLater } from '@/utils/clipboard';

/** Building blocks of the dashboard's pages. */

export function DashboardPage({
  title,
  text,
  actions,
  children,
}: {
  title: string;
  text?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <PageHeader description={text} title={title}>
        {actions}
      </PageHeader>
      <PageContainer className="h-auto min-h-0 sm:gap-6">
        {children}
      </PageContainer>
    </>
  );
}

export function Section({
  title,
  text,
  action,
  children,
}: {
  title?: string;
  text?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-4 rounded-xl border bg-card p-4 text-sm shadow-xs md:p-6">
      {title && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-[1_1_180px]">
            <h2 className="font-semibold text-base">{title}</h2>
            {text && <p className="text-muted-foreground">{text}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const TONES = {
  plain: 'bg-muted',
  good: 'bg-good-subtle text-good',
  warn: 'bg-warn-subtle text-warn',
  bad: 'bg-bad-subtle text-bad',
};

export function StatusBadge({
  tone = 'plain',
  children,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-block max-w-full truncate rounded-full px-2.5 py-px font-medium text-xs leading-5',
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Empty({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="grid justify-items-center gap-2 px-4 py-9 text-center">
      <strong>{title}</strong>
      <p className="text-muted-foreground">{text}</p>
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}

/** Waits for a query: a placeholder, then its data or why it failed. */
export function Loaded<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) {
    return children(query.data);
  }
  if (query.isError) {
    return (
      <div
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-bad/40 bg-bad-subtle px-4 py-3.5 text-sm"
        role="alert"
      >
        <div>
          <strong>This could not be loaded</strong>
          <p>{query.error.message}</p>
        </div>
        <Button onClick={() => query.refetch()} variant="outline">
          Try again
        </Button>
      </div>
    );
  }
  return <Skeleton className="h-48 w-full rounded-xl" />;
}

/** Copies `text`, which may still have to be fetched. */
export function CopyText({
  text,
  className,
  children = 'Copy',
}: {
  text: () => string | Promise<string>;
  className?: string;
  children?: string;
}) {
  const [busy, setBusy] = useState(false);
  const copy = async () => {
    setBusy(true);
    try {
      await copyLater(text());
      toast.success('Copied');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not copy');
    }
    setBusy(false);
  };
  return (
    <Button
      className={className}
      disabled={busy}
      onClick={copy}
      size="sm"
      type="button"
      variant="outline"
    >
      {children}
    </Button>
  );
}

/** `text` is what Copy copies, when it differs from what is shown. */
export function CodeBlock({
  children,
  text = () => children,
}: {
  children: string;
  text?: () => string | Promise<string>;
}) {
  return (
    <div className="relative">
      <pre className="wrap-anywhere whitespace-pre-wrap rounded-lg border bg-muted p-3.5 pe-20 font-mono text-[12.5px] leading-normal">
        {children}
      </pre>
      <CopyText className="absolute end-2 top-2" text={text} />
    </div>
  );
}

export interface Column<T> {
  title: string;
  /** Numbers are aligned at their end. */
  numeric?: boolean;
  cell: (row: T) => ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="text-muted-foreground text-xs">
            {columns.map(({ title, numeric }) => (
              <th
                className={cn(
                  'whitespace-nowrap pe-4 pb-2.5 text-start font-medium last:pe-0',
                  numeric && 'not-last:pe-7 text-end',
                )}
                key={title}
                scope="col"
              >
                {title || <span className="sr-only">Actions</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr className="border-t" key={rowKey(row)}>
              {columns.map(({ title, numeric, cell }) => (
                <td
                  className={cn(
                    'wrap-anywhere py-3 pe-4 last:pe-0',
                    numeric && 'not-last:pe-7 text-end tabular-nums',
                  )}
                  key={title}
                >
                  {cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
