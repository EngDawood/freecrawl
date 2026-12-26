'use client';

import { Button } from '@freecrawl/ui/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@freecrawl/ui/components/ui/dialog';
import { Input } from '@freecrawl/ui/components/ui/input';
import { Label } from '@freecrawl/ui/components/ui/label';
import { format } from 'date-fns';
import Link from 'next/link';
import { type FormEvent, type ReactNode, useState } from 'react';
import { toast } from 'sonner';
import { mcpConfig } from '@/lib/mcp-config';
import {
  type ApiKey,
  useCreateKey,
  useDeleteKey,
  useRegenerateKey,
  useUpdateKey,
} from '@/query/dashboard.client';
import { CodeBlock } from './blocks';

export type OpenDialog =
  /** Without a key, it makes a new one. */
  | { kind: 'edit'; apiKey?: ApiKey }
  | { kind: 'regenerate' | 'delete'; apiKey: ApiKey }
  | { kind: 'made'; token: string };

type SetDialog = (dialog: OpenDialog | null) => void;

export function KeyDialogs({
  dialog,
  setDialog,
}: {
  dialog: OpenDialog | null;
  setDialog: SetDialog;
}) {
  return (
    <Dialog
      onOpenChange={(open) => !open && setDialog(null)}
      open={dialog !== null}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto">
        {dialog?.kind === 'edit' && (
          <EditKey apiKey={dialog.apiKey} setDialog={setDialog} />
        )}
        {dialog?.kind === 'regenerate' && (
          <RegenerateKey apiKey={dialog.apiKey} setDialog={setDialog} />
        )}
        {dialog?.kind === 'delete' && (
          <DeleteKey apiKey={dialog.apiKey} setDialog={setDialog} />
        )}
        {dialog?.kind === 'made' && (
          <KeyMade close={() => setDialog(null)} token={dialog.token} />
        )}
      </DialogContent>
    </Dialog>
  );
}

const nameOf = (key: ApiKey) => key.name ?? 'unnamed key';
const endOfDay = (day: string) =>
  day ? new Date(`${day}T23:59:59`).toISOString() : null;

function EditKey({
  apiKey,
  setDialog,
}: {
  apiKey?: ApiKey;
  setDialog: SetDialog;
}) {
  const oldDay = apiKey?.expiresAt
    ? format(new Date(apiKey.expiresAt), 'yyyy-MM-dd')
    : '';
  const [name, setName] = useState(apiKey?.name ?? '');
  const [day, setDay] = useState(oldDay);
  const create = useCreateKey();
  const update = useUpdateKey();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!apiKey) {
      create.mutate(
        { name, expiresAt: endOfDay(day) },
        { onSuccess: ({ key }) => setDialog({ kind: 'made', token: key }) },
      );
      return;
    }
    update.mutate(
      {
        id: apiKey.id,
        name,
        // An unchanged date is left out: an expired key can still be renamed.
        ...(day !== oldDay && { expiresAt: endOfDay(day) }),
      },
      {
        onSuccess: () => {
          toast.success('Saved');
          setDialog(null);
        },
      },
    );
  };

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <DialogHeader>
        <DialogTitle>
          {apiKey ? `Edit ${nameOf(apiKey)}` : 'New API key'}
        </DialogTitle>
        <DialogDescription className="sr-only">
          Name and expiry date of the key
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-1.5">
        <Label htmlFor="key-name">Name</Label>
        <Input
          autoComplete="off"
          autoFocus
          dir="auto"
          id="key-name"
          maxLength={64}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Claude on my phone"
          required
          value={name}
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="key-expires">Expires</Label>
        <Input
          id="key-expires"
          min={format(new Date(), 'yyyy-MM-dd')}
          onChange={(event) => setDay(event.target.value)}
          type="date"
          // The browser would refuse an old date that was not touched.
          {...(day === oldDay && { min: undefined })}
          value={day}
        />
        <p className="text-muted-foreground text-xs">Empty: never.</p>
      </div>
      <DialogFooter>
        <Button onClick={() => setDialog(null)} type="button" variant="outline">
          Cancel
        </Button>
        <Button
          disabled={!name.trim() || create.isPending || update.isPending}
          type="submit"
        >
          {apiKey ? 'Save' : 'Create key'}
        </Button>
      </DialogFooter>
    </form>
  );
}

function Confirm({
  title,
  text,
  label,
  busy,
  run,
  cancel,
}: {
  title: string;
  text: string;
  label: string;
  busy: boolean;
  run: () => void;
  cancel: () => void;
}) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{text}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button onClick={cancel} variant="outline">
          Cancel
        </Button>
        <Button disabled={busy} onClick={run} variant="destructive">
          {label}
        </Button>
      </DialogFooter>
    </>
  );
}

function RegenerateKey({
  apiKey,
  setDialog,
}: {
  apiKey: ApiKey;
  setDialog: SetDialog;
}) {
  const regenerate = useRegenerateKey();
  return (
    <Confirm
      busy={regenerate.isPending}
      cancel={() => setDialog(null)}
      label="Regenerate"
      run={() =>
        regenerate.mutate(apiKey.id, {
          onSuccess: ({ key }) => setDialog({ kind: 'made', token: key }),
        })
      }
      text="The current key stops working at once. Every app that uses it needs the new one."
      title={`Regenerate ${nameOf(apiKey)}?`}
    />
  );
}

function DeleteKey({
  apiKey,
  setDialog,
}: {
  apiKey: ApiKey;
  setDialog: SetDialog;
}) {
  const remove = useDeleteKey();
  return (
    <Confirm
      busy={remove.isPending}
      cancel={() => setDialog(null)}
      label="Delete key"
      run={() =>
        remove.mutate(apiKey.id, {
          onSuccess: () => {
            toast.success('Key deleted');
            setDialog(null);
          },
        })
      }
      text="Apps that use this key stop working at once."
      title={`Delete ${nameOf(apiKey)}?`}
    />
  );
}

const Labelled = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
    <p className="font-medium text-sm">{label}</p>
    {children}
  </div>
);

/** The key itself and how to use it, after it was made. */
function KeyMade({ token, close }: { token: string; close: () => void }) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>Your new API key</DialogTitle>
        <DialogDescription>
          It can be copied again from the API keys page.
        </DialogDescription>
      </DialogHeader>
      <Labelled label="API key">
        <CodeBlock>{token}</CodeBlock>
      </Labelled>
      <Labelled label="Config for MCP clients">
        <CodeBlock>{mcpConfig(token)}</CodeBlock>
      </Labelled>
      <p className="text-muted-foreground text-xs">
        The{' '}
        <Link className="underline underline-offset-3" href="/app/mcp">
          MCP
        </Link>{' '}
        page has the steps for each client.
      </p>
      <DialogFooter>
        <Button onClick={close} variant="outline">
          Done
        </Button>
      </DialogFooter>
    </>
  );
}
