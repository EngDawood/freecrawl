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
import { useState } from 'react';
import {
  claudeCodeCommand,
  isUsable,
  mcpConfig,
  mcpUrl,
} from '@/lib/mcp-config';
import {
  type ApiKey,
  revealKey,
  useApiKeys,
  useMeta,
} from '@/query/dashboard.client';
import {
  CodeBlock,
  DashboardPage,
  DataTable,
  Empty,
  Loaded,
  Section,
} from './blocks';

const STEPS = [
  {
    title: 'Claude Code',
    text: 'Run this once in a terminal.',
    make: claudeCodeCommand,
  },
  {
    title: 'Clients with a config file',
    text: 'For example Cursor or VS Code. Some of them name the outer property differently.',
    make: mcpConfig,
  },
];

export function McpPage() {
  const keys = useApiKeys();
  const meta = useMeta();
  return (
    <DashboardPage text="Use freecrawl from any MCP client." title="MCP">
      <Loaded query={keys}>
        {(all) => (
          <>
            <WithKey keys={all.filter((k) => k.copyable && isUsable(k))} />
            <Section
              text="For the Claude apps and other clients that log in by themselves. Add a custom connector with this URL, then enter the access password when it asks."
              title="With the access password"
            >
              <CodeBlock>{mcpUrl()}</CodeBlock>
            </Section>
          </>
        )}
      </Loaded>
      <Loaded query={meta}>
        {({ tools }) => (
          <Section text="What a client can do." title="Tools">
            <DataTable
              columns={[
                {
                  title: 'Tool',
                  cell: (tool) => (
                    <>
                      <code className="font-mono font-semibold">
                        {tool.name}
                      </code>
                      <p className="text-muted-foreground">
                        {tool.description}
                      </p>
                    </>
                  ),
                },
              ]}
              rowKey={(tool) => tool.name}
              rows={tools}
            />
          </Section>
        )}
      </Loaded>
    </DashboardPage>
  );
}

function WithKey({ keys }: { keys: ApiKey[] }) {
  const [chosen, setChosen] = useState('');
  const key = keys.find(({ id }) => id === chosen) ?? keys[0];

  if (!key) {
    return (
      <Section title="With an API key">
        <Empty
          text="Create one first, or regenerate one that was made before keys could be copied."
          title="No API key to fill in"
        >
          <Button asChild>
            <Link href="/app/api-keys">Go to API keys</Link>
          </Button>
        </Empty>
      </Section>
    );
  }

  return (
    <Section
      action={
        <Select onValueChange={setChosen} value={key.id}>
          <SelectTrigger
            aria-label="API key"
            className="max-w-full"
            icon={null}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {keys.map(({ id, name }) => (
              <SelectItem key={id} value={id}>
                {name ?? 'Unnamed key'}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
      text="Copy fills in the real key."
      title="With an API key"
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        {STEPS.map(({ title, text, make }) => (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-2" key={title}>
            <div>
              <h3 className="font-semibold">{title}</h3>
              <p className="text-muted-foreground">{text}</p>
            </div>
            <CodeBlock text={() => revealKey(key.id).then(make)}>
              {make(`${key.start}…`)}
            </CodeBlock>
          </div>
        ))}
      </div>
    </Section>
  );
}
