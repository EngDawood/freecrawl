import {
  and,
  apiKey,
  createDBD1,
  desc,
  eq,
  gt,
  isNull,
  or,
  sql,
} from '@freecrawl/db-d1';
import type { AppContext } from '@/lib/context';
import { openKey, sealKey } from '@/lib/key-vault';
import { usageByClient } from '@/lib/usage';

const PREFIX = 'fc_';
const START_LENGTH = 8;

export const isApiKey = (token: string) => token.startsWith(PREFIX);

const nowIso = () => new Date().toISOString();

export async function hashKey(key: string) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(key),
  );
  return Buffer.from(digest).toString('hex');
}

/** Runs before the D1 middleware, so it opens its own client. */
const db = (c: AppContext) => createDBD1(c.env.DB_V0);

/** Returns the key's id when it exists, is enabled and has not expired. */
export async function verifyApiKey(c: AppContext, key: string) {
  const [row] = await db(c)
    .select({ id: apiKey.id })
    .from(apiKey)
    .where(
      and(
        eq(apiKey.keyHash, await hashKey(key)),
        eq(apiKey.enabled, true),
        or(isNull(apiKey.expiresAt), gt(apiKey.expiresAt, nowIso())),
      ),
    )
    .limit(1);
  if (!row) {
    return null;
  }

  c.executionCtx.waitUntil(
    db(c)
      .update(apiKey)
      .set({ lastRequest: nowIso() })
      .where(eq(apiKey.id, row.id))
      .run(),
  );
  return row.id;
}

export async function listApiKeys(c: AppContext) {
  const usage = new Map(
    (await usageByClient(c, 30)).map(({ id, ...count }) => [id, count]),
  );
  const keys = await db(c)
    .select({
      id: apiKey.id,
      name: apiKey.name,
      start: apiKey.start,
      enabled: apiKey.enabled,
      expiresAt: apiKey.expiresAt,
      lastRequest: apiKey.lastRequest,
      copyable: sql<number>`${apiKey.keySealed} IS NOT NULL`,
    })
    .from(apiKey)
    .orderBy(desc(apiKey.createdAt));
  return keys.map((key) => ({
    ...key,
    copyable: Boolean(key.copyable),
    usage30d: usage.get(key.id) ?? { ok: 0, errors: 0 },
  }));
}

async function newKey(c: AppContext, id: string) {
  const random = crypto.getRandomValues(new Uint8Array(32));
  const key = PREFIX + Buffer.from(random).toString('base64url');
  return {
    key,
    columns: {
      start: key.slice(0, START_LENGTH),
      keyHash: await hashKey(key),
      keySealed: await sealKey(c.env.JWT_SECRET, id, key),
    },
  };
}

export async function createApiKey(
  c: AppContext,
  { name, expiresAt = null }: { name: string; expiresAt?: string | null },
) {
  const id = crypto.randomUUID();
  const { key, columns } = await newKey(c, id);
  await db(c)
    .insert(apiKey)
    .values({ id, name, expiresAt, createdAt: nowIso(), ...columns });
  return { id, key };
}

/** Replaces the key. The old one stops working at once. */
export async function regenerateApiKey(c: AppContext, id: string) {
  const { key, columns } = await newKey(c, id);
  const rows = await db(c)
    .update(apiKey)
    .set(columns)
    .where(eq(apiKey.id, id))
    .returning({ id: apiKey.id });
  return rows.length ? { id, key } : null;
}

/** `key` is null when it was never stored or can no longer be decrypted. */
export async function revealApiKey(c: AppContext, id: string) {
  const [row] = await db(c)
    .select({ sealed: apiKey.keySealed })
    .from(apiKey)
    .where(eq(apiKey.id, id));
  return row
    ? { key: row.sealed && (await openKey(c.env.JWT_SECRET, id, row.sealed)) }
    : null;
}

export async function updateApiKey(
  c: AppContext,
  id: string,
  changes: { name?: string; enabled?: boolean; expiresAt?: string | null },
) {
  const rows = await db(c)
    .update(apiKey)
    .set(changes)
    .where(eq(apiKey.id, id))
    .returning({ id: apiKey.id });
  return rows[0];
}

export async function deleteApiKey(c: AppContext, id: string) {
  const rows = await db(c)
    .delete(apiKey)
    .where(eq(apiKey.id, id))
    .returning({ id: apiKey.id });
  return rows[0];
}
