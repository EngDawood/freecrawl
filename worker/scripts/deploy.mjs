// Deploys the worker, or a preview of the current branch with `--preview`.
// Either way it ends the previous test key and starts the one whose hash is in
// the commit message, if any. See src/lib/test-key.ts.
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { committedTestKey, currentBranch } from './commit-test-key.mjs';
import {
  config,
  deployedBindings,
  root,
  wrangler,
} from './deployed-worker.mjs';

// `wrangler preview` needs 4.135 or later. Only previews use this version, so
// that raising it cannot change how the live worker is built.
const PREVIEW_WRANGLER = 'wrangler@4.177.0';
const PRODUCTION = 'production';
const isPreview = process.argv.includes('--preview');

function readBindings() {
  try {
    return deployedBindings();
  } catch (error) {
    if (isPreview) {
      throw error;
    }
    return []; // First deploy: there is no worker to read yet.
  }
}

/** Arguments that give this deployment its test key. */
function testKeyArgs(bindings) {
  const scope = isPreview ? `branch/${currentBranch()}` : PRODUCTION;
  const store = bindings.find(({ name }) => name === 'FREECRAWL_READ_STORE');
  if (!store) {
    return [];
  }
  const deployedAt = String(Date.now());
  try {
    // Older deployments keep their own URL. This tells them their key ended.
    wrangler(
      ...['kv', 'key', 'put', `test-key:${scope}`, deployedAt],
      ...['--namespace-id', store.namespace_id, '--remote'],
      ...['--expiration-ttl', '7200'],
    );
    const hash = committedTestKey();
    return hash ? ['--var', `TEST_KEY:${hash}.${deployedAt}.${scope}`] : [];
  } catch (error) {
    console.warn(`Deploying without a test key: ${error.message}`);
    return [];
  }
}

/** Previews inherit no bindings, so give them the deployed worker's. */
function previewConfig(bindings) {
  const find = (name) => bindings.find((binding) => binding.name === name);
  return {
    name: config.name,
    main: 'src/index.ts',
    compatibility_date: config.compatibility_date,
    compatibility_flags: config.compatibility_flags,
    minify: true,
    assets: config.assets,
    previews: {
      vars: config.vars,
      browser: config.browser,
      observability: config.observability,
      kv_namespaces: config.kv_namespaces.map(({ binding }) => ({
        binding,
        id: find(binding).namespace_id,
      })),
      d1_databases: config.d1_databases.map(({ binding }) => ({
        binding,
        database_id: find(binding).database_id,
      })),
    },
  };
}

const bindings = readBindings();
const keyArgs = testKeyArgs(bindings);

if (isPreview) {
  // Paths in a config are relative to it, so it has to be in this folder.
  const file = join(root, 'wrangler.preview.tmp.json');
  writeFileSync(file, JSON.stringify(previewConfig(bindings)));
  try {
    execFileSync(
      'pnpm',
      [
        ...['dlx', PREVIEW_WRANGLER, 'preview'],
        ...['--config', file, '--name', currentBranch()],
        ...keyArgs,
      ],
      { cwd: root, stdio: 'inherit' },
    );
  } finally {
    rmSync(file, { force: true });
  }
} else {
  wrangler('deploy', '--minify', ...keyArgs);
}
