---
name: freecrawl-dev
description: Change, verify and deploy the freecrawl worker's code. Use when editing worker/ or web/, adding an endpoint or MCP tool, running it locally, or deploying, migrating or setting secrets on Cloudflare.
---

# Freecrawl dev

Commands live in `package.json` scripts. This file holds what they don't say.

## Layout

- `worker/src/routers/<area>/`: oRPC handlers. `routers/index.ts` is the route table.
- `worker/packages/`: workspace libraries the worker imports as `@freecrawl/*`. They are bundled into it and never deployed alone.
  - `types`: zod schemas and types shared by contracts, handlers and MCP tools.
  - `contracts`: one oRPC contract per endpoint. Handlers implement contracts.
  - `runtime`: env keys, auth mode and brand settings.
  - `db/db-d1`: D1 schema and migrations for activity logs, API keys, usage counts and web app logins.
  - `auth`, `db/db-auth`: Better Auth and its Postgres schema, from upstream. Unused at runtime under `AUTH_MODE=jwt`, but the worker still imports their types and helpers, so the build needs them.
  - `typescript-config`: shared tsconfig.
- `worker/src/mcp/`: MCP server mounted at `/mcp` in `app.ts`. One file per area in `tools/`, shared result and error helpers in `format.ts`, shared option schemas (reused from `worker/packages/types`) in `options.ts`. `serve.ts` runs a request and counts its tool calls.
- `worker/src/firecrawl/`: Firecrawl v1 routes (`/v1/*`) and the browser code behind them. Plain Hono, not oRPC, so they are absent from the OpenAPI spec. `mcp/tools/browser.ts` calls `service.ts` directly. Needs the `BROWSER` binding.
- `web/`: the `/app` UI, a Next.js static export ported from Deepcrawl's dashboard. Shared components are in `web/ui`. `web/lib/playground/browser-operations.ts` holds scrape, search and map, which Deepcrawl does not have.
- `worker/src/webapp/`: the cookie-only side of the app. `routes.ts` serves pages with a nonce CSP and the copy of the API that the playground calls, `api.ts` the dashboard's own `/app/api/*` routes, `session.ts` logins (one D1 row each, so they can be ended), `sources.ts` the source tests.
- `worker/src/lib/usage.ts`: counts per day, client and tool. A new HTTP route is counted once it is mapped to its MCP tool name there.
- `worker/src/lib/api-keys.ts`: `fc_` keys; `key-vault.ts` encrypts the copy that can be shown again. `owner.ts` gives the web app, API keys and MCP one user id, so they share logs.
- `worker/openapi_orpc.yaml`: generated. Regenerate with `pnpm -C worker gen:openapi`; hand edits are overwritten.

## Add or change an endpoint

1. Edit the schema in `worker/packages/types`, then the contract in `worker/packages/contracts/src`.
2. Implement the handler in `worker/src/routers/<area>/`, then register it in `routers/index.ts`.
3. `pnpm -C worker gen:openapi`.
4. Done when `pnpm -C worker check` passes (typecheck plus `biome ci`) and the regenerated yaml diff shows the new route.

`pnpm -C worker fix` applies biome formatting.

## Add an MCP tool

1. Register `<verb>_<noun>` (no server prefix, clients add their own) in `worker/src/mcp/tools/`, with a title, a description (args, returns, errors) and annotations. Call the oRPC router in-process through `client`, so auth, caching and logs match the HTTP API.
2. Add it to the server `instructions` in `mcp/server.ts`, saying when to prefer it over its neighbours.
3. Add its row to `skills/freecrawl-mcp/SKILL.md`, and any new route to `skills/freecrawl-api/SKILL.md`.
4. Done when `tools/list` on a local worker shows it and a `tools/call` returns real content.

## Run locally

From `worker/`:

```bash
pnpm -C .. build:web
pnpm exec wrangler d1 migrations apply DB_V0 --local
pnpm exec wrangler dev --var JWT_SECRET:dev --var MCP_OAUTH_PASSWORD:local-password-of-24-chars
```

Restart it after every `build:web`: it returns 500 for pages once `web/out` is replaced.

Mint a token with `JWT_SECRET=dev` (see `freecrawl-api`). The first browser call downloads Chrome. Code passed to `page.evaluate` runs in the page, where the bundler's helpers do not exist: keep it free of named inner functions, and test with `--minify` too, since deploys are minified.

## Test a pushed version

A test key lets you call the version you just pushed without asking the user for an API key. Make one only when you changed the worker or the web app and need to check that change once deployed.

1. `pnpm test-key` saves a key in `.test-key` (git-ignored) and prints a `Test-Key: <hash>` line.
2. Put that line, alone on a line, in the message of the last commit you push. The key itself stays out of commits, pull requests and chat.
3. Once the Cloudflare build is done, call the preview URL from its pull request comment: `curl -H "Authorization: Bearer $(cat .test-key)" "$URL/read?url=https://example.com"`. `/mcp` takes the same key.
4. Merging that commit gives production the same key.

The key lasts one hour from the deploy, for 200 tool calls, and cannot read logs. Each deploy ends the previous key of that branch, or of production, within about a minute, even when it brings no new key. Expired? Make a new key and push it with your next change.

Previews use the live database and KV, so treat writes and deletes there as production ones, and a migration must be applied before its preview works.

## Deploy

Use the root scripts (`pnpm run deploy`, `pnpm migrate`); bare `pnpm deploy` is a pnpm built-in. `wrangler.jsonc` has no `env.production`, so the `deploy` script inside `worker/` fails against it.

- Cloudflare builds every push: `main` runs `pnpm run deploy`, other branches run `pnpm run preview`. Both go through `worker/scripts/deploy.mjs` and expect `web/out` to be built. The preview command is set per account, in the worker's build settings.
- `name` in `wrangler.jsonc` decides which worker is deployed. A name that does not match the existing worker creates a new one without its secrets.
- `pnpm build` builds the web app and a dry-run bundle; run it before deploying.
- `AUTH_MODE=jwt`. `JWT_SECRET` is a Wrangler secret (`wrangler secret put JWT_SECRET` from `worker/`), never committed. `MCP_OAUTH_PASSWORD` (24+ characters) gates the web app and the MCP OAuth consent page and is set the same way; without it `/oauth/authorize` returns 503 and nobody can log in to `/app`. `worker/.dev.vars.example` lists secret names only.
- `pnpm migrate` needs `CLOUDFLARE_API_TOKEN` and applies to the remote D1 `DB_V0`. `wrangler d1 migrations apply --remote` refuses a config without `database_id`, so `worker/scripts/migrate-remote.mjs` reads the ID from the deployed worker first.
- `wrangler.jsonc` has no KV or D1 IDs on purpose: deploys reuse the worker's current bindings, or create them in a new account. Leave `database_name` out too: a name that differs from the bound database makes the deploy switch to a new, empty one. Set `CLOUDFLARE_ACCOUNT_ID` when the login reaches several accounts.

## Stale docs

`worker/README.md` came from upstream: its `env:bootstrap` step and `--env=production` flags do not apply here. The root `README.md` is current.
