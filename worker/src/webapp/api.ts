import type { ListToolsResult } from '@modelcontextprotocol/sdk/types.js';
import { Hono } from 'hono';
import { z } from 'zod/v4';
import {
  createApiKey,
  deleteApiKey,
  listApiKeys,
  regenerateApiKey,
  revealApiKey,
  updateApiKey,
} from '@/lib/api-keys';
import type { AppBindings, AppContext } from '@/lib/context';
import { readUsage, USAGE_DAYS } from '@/lib/usage';
import { serveMcp } from '@/mcp/serve';
import { endOtherSessions, listSessions } from './session';
import { listSources, testSource } from './sources';

/** The dashboard's data, under /app/api. The caller is already logged in. */

const KeyName = z.string().trim().min(1).max(64);
const Expiry = z.iso
  .datetime()
  .refine((at) => new Date(at) > new Date(), 'The date must be in the future')
  .nullable();
const CreateKeySchema = z.object({
  name: KeyName,
  expiresAt: Expiry.optional(),
});
const UpdateKeySchema = z
  .object({ name: KeyName, enabled: z.boolean(), expiresAt: Expiry })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Nothing to update');
const UsageQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(USAGE_DAYS).default(30),
  client: z.string().optional(),
});

const api = new Hono<AppBindings>();

const invalid = (c: AppContext, error: z.ZodError) =>
  c.json({ error: z.prettifyError(error) }, 400);
const keyNotFound = (c: AppContext) =>
  c.json({ error: 'API key not found' }, 404);

api.get('/keys', async (c) => c.json(await listApiKeys(c)));

api.post('/keys', async (c) => {
  const body = CreateKeySchema.safeParse(await c.req.json().catch(() => null));
  return body.success
    ? c.json(await createApiKey(c, body.data), 201)
    : invalid(c, body.error);
});

api.patch('/keys/:id', async (c) => {
  const body = UpdateKeySchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) {
    return invalid(c, body.error);
  }
  const key = await updateApiKey(c, c.req.param('id'), body.data);
  return key ? c.json(key) : keyNotFound(c);
});

api.delete('/keys/:id', async (c) => {
  const key = await deleteApiKey(c, c.req.param('id'));
  return key ? c.json(key) : keyNotFound(c);
});

api.get('/keys/:id/token', async (c) => {
  const found = await revealApiKey(c, c.req.param('id'));
  if (!found) {
    return keyNotFound(c);
  }
  return found.key
    ? c.json({ key: found.key })
    : c.json(
        { error: 'This key cannot be shown again. Regenerate it instead.' },
        409,
      );
});

api.post('/keys/:id/regenerate', async (c) => {
  const key = await regenerateApiKey(c, c.req.param('id'));
  return key ? c.json(key) : keyNotFound(c);
});

api.get('/usage', async (c) => {
  const query = UsageQuerySchema.safeParse(c.req.query());
  return query.success
    ? c.json(await readUsage(c, query.data.days, query.data.client))
    : invalid(c, query.error);
});

api.get('/sources', (c) => c.json(listSources(c)));

api.post('/sources/:name/test', async (c) => {
  const result = await testSource(c, c.req.param('name'));
  return result
    ? c.json(result)
    : c.json({ error: 'This source is not set up' }, 404);
});

api.get('/sessions', async (c) => c.json(await listSessions(c)));

api.delete('/sessions', async (c) => {
  await endOtherSessions(c);
  return c.body(null, 204);
});

/**
 * Asks the MCP server itself, so the page never lists other tools than it. The
 * SDK's own client cannot be used: it needs `eval`, which Workers do not have.
 */
async function listTools(c: AppContext) {
  const response = await serveMcp(
    c,
    new Request(c.req.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    }),
  );
  const { result } = await response.json<{ result: ListToolsResult }>();
  return result.tools.map(({ name, description = '' }) => ({
    name,
    // The rest lists arguments and errors, for models.
    description: description.split('\n')[0],
  }));
}

api.get('/meta', async (c) =>
  c.json({
    tools: await listTools(c),
    // A plain text variable set in the Cloudflare dashboard is a string.
    activityLogs: String(c.env.ENABLE_ACTIVITY_LOGS) === 'true',
  }),
);

export default api;
