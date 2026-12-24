// Applies the D1 migrations to the database the deployed worker is bound to.
// wrangler.jsonc has no database_id, which `d1 migrations apply --remote`
// requires, so read it from the deployed worker and pass a temporary config.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { unstable_readConfig } from 'wrangler';

const root = resolve(import.meta.dirname, '..');
const { name, compatibility_date, d1_databases } = unstable_readConfig({
  config: join(root, 'wrangler.jsonc'),
});
const db = d1_databases.find(({ binding }) => binding === 'DB_V0');

function wranglerJson(...args) {
  const out = execFileSync('wrangler', [...args, '--name', name, '--json'], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['inherit', 'pipe', 'inherit'],
  });
  // Wrangler may print notices, such as its proxy one, before the JSON.
  return JSON.parse(out.slice(out.search(/^[[{]/m)));
}

const { versions } = wranglerJson('deployments', 'status');
const version = wranglerJson('versions', 'view', versions[0].version_id);
const remote = version.resources.bindings.find(
  (binding) => binding.type === 'd1' && binding.name === db.binding,
);
if (!remote) {
  console.error(
    `The deployed worker "${name}" has no ${db.binding} database. Deploy first: that creates it.`,
  );
  process.exit(1);
}

const dir = mkdtempSync(join(tmpdir(), 'freecrawl-migrate-'));
try {
  const config = join(dir, 'wrangler.json');
  writeFileSync(
    config,
    JSON.stringify({
      name,
      compatibility_date,
      d1_databases: [
        {
          ...db,
          database_id: remote.database_id,
          migrations_dir: resolve(root, db.migrations_dir),
        },
      ],
    }),
  );
  execFileSync(
    'wrangler',
    ['d1', 'migrations', 'apply', db.binding, '--remote', '--config', config],
    { cwd: root, stdio: 'inherit' },
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
