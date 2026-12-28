// Reads the deployed worker. wrangler.jsonc has no resource IDs on purpose, so
// commands that need them take them from here.
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { unstable_readConfig } from 'wrangler';

export const root = resolve(import.meta.dirname, '..');
export const config = unstable_readConfig({
  config: join(root, 'wrangler.jsonc'),
});

export function wrangler(...args) {
  execFileSync('wrangler', args, { cwd: root, stdio: 'inherit' });
}

function wranglerJson(...args) {
  const out = execFileSync(
    'wrangler',
    [...args, '--name', config.name, '--json'],
    { cwd: root, encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] },
  );
  // Wrangler may print notices, such as its proxy one, before the JSON.
  return JSON.parse(out.slice(out.search(/^[[{]/m)));
}

/** The live version's bindings. Throws when the worker is not deployed yet. */
export function deployedBindings() {
  const { versions } = wranglerJson('deployments', 'status');
  const version = wranglerJson('versions', 'view', versions[0].version_id);
  return version.resources.bindings;
}
