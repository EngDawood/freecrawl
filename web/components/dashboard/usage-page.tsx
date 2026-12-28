'use client';

import { Button } from '@freecrawl/ui/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@freecrawl/ui/components/ui/select';
import Link from 'next/link';
import { parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import type { ReactNode } from 'react';
import { type Usage, useApiKeys, useUsage } from '@/query/dashboard.client';
import { DashboardPage, DataTable, Empty, Loaded, Section } from './blocks';
import { UsageChart } from './usage-chart';

const RANGES = ['7', '30', '90'] as const;
/** Select has no empty value. */
const ALL = 'all';

/** Keys that agents make to test a deploy. The worker names them so. */
const TEST_KEY = /^test_/;

const count = (n: number) => n.toLocaleString('en-US');

export function UsagePage() {
  const [{ days, client }, setFilters] = useQueryStates({
    days: parseAsStringLiteral(RANGES).withDefault('30'),
    client: parseAsString.withDefault(''),
  });
  const keys = useApiKeys();
  const usage = useUsage(Number(days), client);
  const names = new Map([
    ['app', 'Web app'],
    ['jwt', 'OAuth or signed token'],
    ...(keys.data ?? []).map(
      (key) => [key.id, key.name ?? 'Unnamed key'] as const,
    ),
  ]);

  return (
    <DashboardPage
      text="Tool calls made through MCP, the HTTP API and the playground."
      title="Usage"
    >
      <div className="flex flex-wrap gap-2.5">
        <Filter
          label="Period"
          onChange={(value) =>
            setFilters({ days: RANGES.find((range) => range === value) })
          }
          options={RANGES.map((range) => [range, `Last ${range} days`])}
          value={days}
        />
        <Filter
          label="Client"
          onChange={(value) =>
            setFilters({ client: value === ALL ? null : value })
          }
          options={[[ALL, 'All clients'], ...names]}
          value={client || ALL}
        />
      </div>
      <Loaded query={usage}>
        {(data) => (
          <Report
            nameOf={
              client
                ? undefined
                : (id) =>
                    names.get(id) ??
                    (TEST_KEY.test(id)
                      ? 'Agent test key'
                      : keys.isPending
                        ? '…'
                        : 'Deleted key')
            }
            usage={data}
          />
        )}
      </Loaded>
    </DashboardPage>
  );
}

function Filter({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: (readonly [string, string])[];
  onChange: (value: string) => void;
}) {
  return (
    <Select onValueChange={onChange} value={value}>
      <SelectTrigger
        aria-label={label}
        className="max-w-full bg-card"
        icon={null}
      >
        <SelectValue placeholder="Deleted key" />
      </SelectTrigger>
      <SelectContent>
        {options.map(([id, name]) => (
          <SelectItem key={id} value={id}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const Tile = ({ label, value }: { label: string; value: string }) => (
  <div>
    <div className="text-muted-foreground">{label}</div>
    <div className="font-semibold text-[28px] leading-tight tracking-tight">
      {value}
    </div>
  </div>
);

const COUNTS = [
  {
    title: 'Successful',
    numeric: true,
    cell: (row: { ok: number }) => count(row.ok),
  },
  {
    title: 'Failed',
    numeric: true,
    cell: (row: { errors: number }) => count(row.errors),
  },
];

/** `nameOf` names the clients when the numbers cover more than one. */
function Report({
  usage,
  nameOf,
}: {
  usage: Usage;
  nameOf?: (id: string) => ReactNode;
}) {
  const ok = usage.days.reduce((n, d) => n + d.ok, 0);
  const errors = usage.days.reduce((n, d) => n + d.errors, 0);

  if (!(ok || errors)) {
    return (
      <Section>
        <Empty
          text="They show up here as soon as a client uses a tool."
          title="No calls in this period"
        >
          <Button asChild variant="outline">
            <Link href="/app/mcp">Connect a client</Link>
          </Button>
        </Empty>
      </Section>
    );
  }

  return (
    <>
      <Section
        text="Days are in UTC. Refused requests are not counted."
        title="Calls per day"
      >
        <div className="flex flex-wrap gap-x-12 gap-y-3">
          <Tile label="Calls" value={count(ok + errors)} />
          <Tile label="Failed" value={count(errors)} />
          <Tile
            label="Success rate"
            value={`${Math.floor((ok / (ok + errors)) * 100)}%`}
          />
        </div>
        <div className="flex gap-4 text-muted-foreground text-xs">
          <span className="flex items-center gap-1.5">
            <i className="size-2.5 rounded-[3px] bg-series-ok" />
            Successful
          </span>
          <span className="flex items-center gap-1.5">
            <i className="size-2.5 rounded-[3px] bg-series-failed" />
            Failed
          </span>
        </div>
        <UsageChart days={usage.days} />
        <details>
          <summary className="cursor-pointer text-muted-foreground">
            Show as table
          </summary>
          <div className="mt-4">
            <DataTable
              columns={[{ title: 'Day', cell: (d) => d.day }, ...COUNTS]}
              rowKey={(d) => d.day}
              rows={usage.days.filter((d) => d.ok + d.errors).reverse()}
            />
          </div>
        </details>
      </Section>
      <Section title="By tool">
        <DataTable
          columns={[
            {
              title: 'Tool',
              cell: (row) => <code className="font-mono">{row.id}</code>,
            },
            ...COUNTS,
          ]}
          rowKey={(row) => row.id}
          rows={usage.tools}
        />
      </Section>
      {nameOf && (
        <Section title="By client">
          <DataTable
            columns={[
              { title: 'Client', cell: (row) => <bdi>{nameOf(row.id)}</bdi> },
              ...COUNTS,
            ]}
            rowKey={(row) => row.id}
            rows={usage.clients}
          />
        </Section>
      )}
    </>
  );
}
