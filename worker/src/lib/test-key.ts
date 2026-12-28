import { createDBD1, eq, sql, toolUsage } from '@freecrawl/db-d1';
import type { AppContext } from '@/lib/context';

/**
 * Test keys let an agent try the version it just pushed. The agent puts the
 * key's hash in its commit message and scripts/deploy.mjs passes it to that
 * deployment as `TEST_KEY`: `<hash>.<deploy time in ms>.<scope>`.
 */

const PREFIX = 'fc_test_';
const LIFETIME_MS = 60 * 60 * 1000;
const MAX_CALLS = 200;

/** Everything else, such as the logs, is refused. */
const ALLOWED_PATH =
  /^\/(?:(?:rpc\/)?(?:read|links)|v1|mcp|docs|openapi)(?:\/|$)/;

export const isTestKey = (key: string) => key.startsWith(PREFIX);

/** Whether a client id, as `apiKeyId` holds it, is a test key's. */
export const isTestKeyId = (id?: string) => !!id?.startsWith('test_');

type Result = { id: string } | { status: 401 | 403 | 429; error: string };

const refuse = (status: 401 | 403 | 429, error: string): Result => ({
  status,
  error,
});

export async function verifyTestKey(
  c: AppContext,
  keyHash: string,
): Promise<Result> {
  const [, hash, time, scope] =
    /^([0-9a-f]{64})\.(\d+)\.(.+)$/.exec(c.env.TEST_KEY ?? '') ?? [];
  const deployedAt = Number(time);
  if (hash !== keyHash || Date.now() > deployedAt + LIFETIME_MS) {
    return refuse(401, 'Unknown or expired test key');
  }

  const id = `test_${hash.slice(0, 16)}`;
  const [newestDeploy, [calls]] = await Promise.all([
    c.env.FREECRAWL_READ_STORE.get(`test-key:${scope}`),
    createDBD1(c.env.DB_V0)
      .select({
        total: sql<number>`SUM(${toolUsage.ok} + ${toolUsage.errors})`,
      })
      .from(toolUsage)
      .where(eq(toolUsage.clientId, id)),
  ]);
  if (Number(newestDeploy) > deployedAt) {
    return refuse(401, 'A newer deploy ended this test key');
  }
  if (!ALLOWED_PATH.test(c.req.path)) {
    return refuse(403, 'Test keys cannot use this route');
  }
  if ((calls?.total ?? 0) >= MAX_CALLS) {
    return refuse(429, `This test key has used its ${MAX_CALLS} calls`);
  }
  return { id };
}
