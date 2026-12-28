import { execFileSync } from 'node:child_process';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

/** The key hash in a commit message's last `Test-Key:` line. */
export const hashIn = (message) =>
  [...message.matchAll(/^Test-Key: ([0-9a-f]{64})\s*$/gm)].at(-1)?.[1];

/**
 * The key hash of the commit being deployed. A merge commit has its own
 * message, so for one of those read the tip of the branch it merged.
 */
export function committedTestKey() {
  const own = hashIn(git('log', '-1', '--format=%B'));
  const merged = git('cat-file', '-p', 'HEAD')
    .split('\n\n')[0]
    .match(/^parent .+$/gm)?.[1]
    ?.slice('parent '.length);
  if (own || !merged) {
    return own;
  }
  try {
    git('cat-file', '-e', merged);
  } catch {
    git('fetch', '--quiet', '--deepen=1'); // CI clones are shallow
  }
  return hashIn(git('log', '-1', '--format=%B', merged));
}

export const currentBranch = () =>
  process.env.WORKERS_CI_BRANCH || git('branch', '--show-current') || 'HEAD';
