// Applies the D1 migrations to the remote database of the current account.
// wrangler.jsonc has no database_id, which `d1 migrations apply --remote`
// requires, so look it up by name and pass it in a temporary config.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { unstable_readConfig } from 'wrangler';

const root = resolve(import.meta.dirname, '..');
const { d1_databases } = unstable_readConfig({
  config: join(root, 'wrangler.jsonc'),
});
const db = d1_databases.find(({ binding }) => binding === 'DB_V0');

const list = execFileSync('wrangler', ['d1', 'list', '--json'], {
  cwd: root,
  encoding: 'utf8',
  stdio: ['inherit', 'pipe', 'inherit'],
});
// Wrangler may print notices, such as its proxy one, before the JSON.
const json = list.slice(list.search(/^\[/m));
const remote = JSON.parse(json).find(({ name }) => name === db.database_name);
if (!remote) {
  console.error(
    `No D1 database named ${db.database_name} in this account. Run the first deploy, which creates it.`,
  );
  process.exit(1);
}

const dir = mkdtempSync(join(tmpdir(), 'freecrawl-migrate-'));
try {
  const config = join(dir, 'wrangler.json');
  writeFileSync(
    config,
    JSON.stringify({
      name: 'freecrawl',
      compatibility_date: '2026-02-05',
      d1_databases: [
        {
          ...db,
          database_id: remote.uuid,
          migrations_dir: resolve(root, db.migrations_dir),
        },
      ],
    }),
  );
  execFileSync(
    'wrangler',
    ['d1', 'migrations', 'apply', 'DB_V0', '--remote', '--config', config],
    { cwd: root, stdio: 'inherit' },
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
