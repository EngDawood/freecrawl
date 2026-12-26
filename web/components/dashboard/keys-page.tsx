'use client';

import { Button } from '@freecrawl/ui/components/ui/button';
import { Switch } from '@freecrawl/ui/components/ui/switch';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { mcpConfig } from '@/lib/mcp-config';
import {
  type ApiKey,
  revealKey,
  useApiKeys,
  useUpdateKey,
} from '@/query/dashboard.client';
import {
  CopyText,
  DashboardPage,
  Empty,
  Loaded,
  Section,
  StatusBadge,
} from './blocks';
import { KeyDialogs, type OpenDialog } from './key-dialogs';

const DAY_MS = 86_400_000;
const count = (n: number) => n.toLocaleString('en-US');

export function KeysPage() {
  const keys = useApiKeys();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  return (
    <DashboardPage
      actions={
        <Button onClick={() => setDialog({ kind: 'edit' })}>New API key</Button>
      }
      text="Give each client a key of its own, to see its use apart and switch it off by itself."
      title="API keys"
    >
      <Loaded query={keys}>
        {(all) => (
          <Section>
            {all.length ? (
              <div className="divide-y">
                {all.map((key) => (
                  <KeyRow apiKey={key} key={key.id} open={setDialog} />
                ))}
              </div>
            ) : (
              <Empty
                text="A client needs one to use the API. MCP clients can also log in with the access password."
                title="No API keys yet"
              />
            )}
          </Section>
        )}
      </Loaded>
      <KeyDialogs dialog={dialog} setDialog={setDialog} />
    </DashboardPage>
  );
}

function KeyRow({
  apiKey,
  open,
}: {
  apiKey: ApiKey;
  open: (dialog: OpenDialog) => void;
}) {
  const { id, usage30d, lastRequest, copyable } = apiKey;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 py-4 first:pt-0 last:pb-0">
      <div className="flex items-center gap-2">
        <bdi className="wrap-anywhere font-semibold">
          {apiKey.name ?? 'Unnamed key'}
        </bdi>
        <Expiry at={apiKey.expiresAt} />
        {!apiKey.enabled && <StatusBadge>Disabled</StatusBadge>}
        <span className="ms-auto flex">
          <Enabled apiKey={apiKey} />
        </span>
      </div>
      {/* A new key starts differently, and must not show the old one. */}
      <Token apiKey={apiKey} key={apiKey.start} />
      <div className="flex flex-wrap items-center gap-1">
        <p className="me-auto text-muted-foreground max-sm:w-full">
          {count(usage30d.ok + usage30d.errors)} calls in 30 days,{' '}
          {count(usage30d.errors)} failed. Last used:{' '}
          {lastRequest
            ? formatDistanceToNow(new Date(lastRequest), { addSuffix: true })
            : 'never'}
          {!copyable && '. Regenerate it to be able to copy it.'}
        </p>
        <Button asChild size="sm" variant="ghost">
          <Link href={`/app?client=${id}`}>Usage</Link>
        </Button>
        <Button
          onClick={() => open({ kind: 'edit', apiKey })}
          size="sm"
          variant="ghost"
        >
          Edit
        </Button>
        <Button
          onClick={() => open({ kind: 'regenerate', apiKey })}
          size="sm"
          variant="ghost"
        >
          Regenerate
        </Button>
        <Button
          className="text-bad hover:text-bad"
          onClick={() => open({ kind: 'delete', apiKey })}
          size="sm"
          variant="outline"
        >
          Delete
        </Button>
      </div>
    </div>
  );
}

function Expiry({ at }: { at: string | null }) {
  if (!at) {
    return null;
  }
  const days = (new Date(at).getTime() - Date.now()) / DAY_MS;
  if (days <= 0) {
    return <StatusBadge tone="bad">Expired</StatusBadge>;
  }
  const date = new Date(at).toLocaleDateString(undefined, {
    dateStyle: 'medium',
  });
  return (
    <StatusBadge tone={days < 7 ? 'warn' : 'plain'}>Until {date}</StatusBadge>
  );
}

function Enabled({ apiKey }: { apiKey: ApiKey }) {
  const update = useUpdateKey();
  return (
    <Switch
      aria-label={`Enable ${apiKey.name ?? 'unnamed key'}`}
      // The new state while it is being saved, and the old one if that fails.
      checked={
        update.isPending
          ? (update.variables.enabled ?? apiKey.enabled)
          : apiKey.enabled
      }
      disabled={update.isPending}
      onCheckedChange={(enabled) => update.mutate({ id: apiKey.id, enabled })}
    />
  );
}

/** Masked: the real key is only fetched when it is needed. */
function Token({ apiKey: { id, start, copyable } }: { apiKey: ApiKey }) {
  const [shown, setShown] = useState<string | null>(null);
  const toggle = async () => {
    try {
      setShown(shown ? null : await revealKey(id));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load it');
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <code className="wrap-anywhere me-auto min-w-0 font-mono text-[13px]">
        {shown ?? `${start}••••••••`}
      </code>
      {copyable && (
        <>
          <Button onClick={toggle} size="sm" variant="outline">
            {shown ? 'Hide' : 'Show'}
          </Button>
          <CopyText text={() => revealKey(id)} />
          <CopyText text={() => revealKey(id).then(mcpConfig)}>
            Copy MCP config
          </CopyText>
        </>
      )}
    </div>
  );
}
