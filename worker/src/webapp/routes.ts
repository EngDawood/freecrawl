import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { sign, verify } from 'hono/jwt';
import { z } from 'zod/v4';
import firecrawl from '@/firecrawl/routes';
import {
  createApiKey,
  deleteApiKey,
  listApiKeys,
  updateApiKey,
} from '@/lib/api-keys';
import {
  type AppBindings,
  type AppContext,
  createContext,
} from '@/lib/context';
import { rpcHandler } from '@/lib/orpc/rpc.handler';
import { ownerSession } from '@/lib/owner';
import { isConfigured, safeEqual } from '@/oauth/oauth';
import { resolveAuthMode } from '@/utils/auth-mode';

/**
 * Serves the static site built from `web/` at /app, gated by
 * MCP_OAUTH_PASSWORD. The login cookie is a JWT without `sub`, so it is
 * rejected as an API bearer, and it only opens the /app/api routes below.
 */

const COOKIE = 'freecrawl_app';
const LOGIN_PATH = '/app/login';
const RPC_PREFIX = '/app/api/rpc';
const LOGIN_TTL_S = 7 * 24 * 60 * 60;
const MAX_KEY_TTL_S = 366 * 24 * 60 * 60;

const KeyName = z.string().trim().min(1).max(64);
const CreateKeySchema = z.object({
  name: KeyName.optional(),
  expiresIn: z.number().int().positive().max(MAX_KEY_TTL_S).optional(),
});
const UpdateKeySchema = z
  .object({ name: KeyName, enabled: z.boolean() })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Nothing to update');

export function isWebAppPath(path: string) {
  // `/` only redirects to `/app`.
  return path === '/' || path === '/app' || path.startsWith('/app/');
}

async function isLoggedIn(c: AppContext) {
  const cookie = getCookie(c, COOKIE);
  if (!cookie) {
    return false;
  }
  try {
    const payload = await verify(cookie, c.env.JWT_SECRET, { alg: 'HS256' });
    return payload.use === 'app';
  } catch {
    return false;
  }
}

/** Serves a built file. Only scripts that are in the HTML get the nonce. */
async function servePage(c: AppContext) {
  const file = await c.env.ASSETS.fetch(c.req.raw);
  c.header('Cache-Control', 'no-store');
  if (!file.headers.get('Content-Type')?.startsWith('text/html')) {
    return c.newResponse(file.body, file);
  }

  const nonce = crypto.randomUUID();
  const html = new HTMLRewriter()
    .on('script', {
      element: (script) => {
        script.setAttribute('nonce', nonce);
      },
    })
    .transform(file);
  c.header(
    'Content-Security-Policy',
    [
      "default-src 'none'",
      `script-src 'self' 'nonce-${nonce}'`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' https: data: blob:", // Images in the Markdown preview
      "font-src 'self' data:",
      "connect-src 'self'",
      "form-action 'self'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
    ].join('; '),
  );
  return c.newResponse(html.body, html);
}

const webapp = new Hono<AppBindings>();

webapp.use('/app/*', async (c, next) => {
  if (resolveAuthMode(c.env.AUTH_MODE) !== 'jwt' || !isConfigured(c.env)) {
    return c.text(
      'The web app needs AUTH_MODE=jwt, JWT_SECRET and an MCP_OAUTH_PASSWORD of at least 24 characters.',
      503,
    );
  }
  // Browsers always send this header, so other sites cannot post here.
  const site = c.req.header('Sec-Fetch-Site');
  if (c.req.method !== 'GET' && site && site !== 'same-origin') {
    return c.json({ error: 'Cross-site request refused' }, 403);
  }
  return next();
});

webapp.get(LOGIN_PATH, async (c) =>
  (await isLoggedIn(c)) ? c.redirect('/app') : servePage(c),
);

webapp.post(LOGIN_PATH, async (c) => {
  const body = await c.req.json().catch(() => null);
  const password: unknown = body?.password;
  if (
    typeof password !== 'string' ||
    !(await safeEqual(password, c.env.MCP_OAUTH_PASSWORD))
  ) {
    return c.json({ error: 'Incorrect password' }, 401);
  }

  const iat = Math.floor(Date.now() / 1000);
  const cookie = await sign(
    { use: 'app', iat, exp: iat + LOGIN_TTL_S },
    c.env.JWT_SECRET,
    'HS256',
  );
  setCookie(c, COOKIE, cookie, {
    path: '/app',
    httpOnly: true,
    sameSite: 'Strict',
    secure: new URL(c.req.url).protocol === 'https:',
    maxAge: LOGIN_TTL_S,
  });
  return c.body(null, 204);
});

webapp.post('/app/logout', (c) => {
  deleteCookie(c, COOKIE, { path: '/app' });
  return c.body(null, 204);
});

webapp.use('/app/api/*', async (c, next) => {
  if (!(await isLoggedIn(c))) {
    return c.json({ error: 'Not logged in' }, 401);
  }
  c.set('session', ownerSession('app'));
  c.header('Cache-Control', 'no-store');
  return next();
});

/** The playground and logs pages use the same router as /rpc. */
webapp.use(`${RPC_PREFIX}/*`, async (c, next) => {
  const { matched, response } = await rpcHandler.handle(c.req.raw, {
    prefix: RPC_PREFIX,
    context: await createContext({ context: c }),
  });
  return matched ? c.newResponse(response.body, response) : next();
});

/** The browser operations: /app/api/v1/scrape, /search and /map. */
webapp.route('/app/api', firecrawl);

webapp.get('/app/api/keys', async (c) => c.json(await listApiKeys(c)));

webapp.post('/app/api/keys', async (c) => {
  const body = CreateKeySchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) {
    return c.json({ error: z.prettifyError(body.error) }, 400);
  }
  return c.json(await createApiKey(c, body.data), 201);
});

webapp.patch('/app/api/keys/:id', async (c) => {
  const body = UpdateKeySchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) {
    return c.json({ error: z.prettifyError(body.error) }, 400);
  }
  const key = await updateApiKey(c, c.req.param('id'), body.data);
  return key ? c.json(key) : c.json({ error: 'API key not found' }, 404);
});

webapp.delete('/app/api/keys/:id', async (c) => {
  const key = await deleteApiKey(c, c.req.param('id'));
  return key ? c.json(key) : c.json({ error: 'API key not found' }, 404);
});

webapp.all('/app/api/*', (c) => c.json({ error: 'Not found' }, 404));

for (const path of ['/app', '/app/*']) {
  webapp.get(path, async (c) =>
    (await isLoggedIn(c)) ? servePage(c) : c.redirect(LOGIN_PATH),
  );
}

export default webapp;
