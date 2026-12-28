// Makes a test key. The key stays in a git-ignored file; the line for the
// commit message holds only its hash.
import { createHash, randomBytes } from 'node:crypto';
import { rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const key = `fc_test_${randomBytes(32).toString('base64url')}`;
const file = resolve(import.meta.dirname, '../../.test-key');
rmSync(file, { force: true });
writeFileSync(file, key, { mode: 0o600 });
console.log(`Test-Key: ${createHash('sha256').update(key).digest('hex')}`);
