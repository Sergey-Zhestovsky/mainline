// Step 0 of the review-branch skill. Plain git, no inference.
//
// Usage: node .claude/skills/review-branch/prepare.mjs [base]
//
// Works out what to review and against what:
//   - With a base, the current checkout is reviewed against that branch or commit.
//   - Without one, it is reviewed against the nearest ancestor branch, so a part branch is
//     reviewed against its host rather than main. On main itself, only uncommitted changes are.
// "The current checkout" means commits plus staged, unstaged and untracked changes.
// Prints a short summary, then a ---JSON--- block for the skill to parse.
import { execFileSync } from 'node:child_process';

const STATUS_NAMES = { A: 'added', M: 'modified', D: 'deleted', T: 'type-changed' };
const MAIN_REFS = new Set(['main', 'origin/main']);
const NEVER_BASE = new Set(['prod', 'origin/prod']);

const git = (args) => {
  try {
    return execFileSync('git', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 64 * 1024 * 1024,
    }).trimEnd();
  } catch {
    return null;
  }
};

const fail = (problem) => {
  console.log(`PROBLEM: ${problem}\n---JSON---`);
  console.log(JSON.stringify({ ok: false, problem }, null, 2));
  process.exit(1);
};

const count = (range) => Number(git(['rev-list', '--count', range]) ?? 0);

if (git(['rev-parse', '--is-inside-work-tree']) !== 'true') fail('Not inside a git work tree.');

const head = git(['rev-parse', 'HEAD']);
const branch = git(['branch', '--show-current']) || null;
const upstream = git(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']);
const requestedBase = process.argv[2];

// ----- Base -----

const findNearestBase = () => {
  const refs = (
    git([
      'for-each-ref',
      '--format=%(refname)%09%(refname:short)',
      'refs/heads',
      'refs/remotes/origin',
    ]) ?? ''
  )
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [full, short] = line.split('\t');
      return { full, short };
    })
    .filter(({ full, short }) => {
      if (full === 'refs/remotes/origin/HEAD') return false;
      if (NEVER_BASE.has(short)) return false;
      return short !== branch && short !== upstream && short !== `origin/${branch}`;
    });

  const candidates = [];

  for (const { full, short } of refs) {
    const tip = git(['rev-parse', full]);
    const mergeBase = git(['merge-base', head, full]);
    if (!tip || !mergeBase) continue;
    // A branch that already contains this one (a child part built on it) is not its base.
    if (mergeBase === head && tip !== head) continue;

    candidates.push({
      ref: short,
      mergeBase,
      behind: count(`${mergeBase}..${head}`),
      ahead: count(`${mergeBase}..${tip}`),
      isMain: MAIN_REFS.has(short),
      isRemote: full.startsWith('refs/remotes/'),
    });
  }

  candidates.sort((a, b) => {
    return (
      a.behind - b.behind ||
      Number(b.isMain) - Number(a.isMain) ||
      Number(a.isRemote) - Number(b.isRemote) ||
      a.ahead - b.ahead ||
      a.ref.localeCompare(b.ref)
    );
  });

  const [best] = candidates;
  if (!best) return null;

  const twin = (ref) => ref.replace(/^origin\//, '');
  const runnerUp = candidates.find((c) => twin(c.ref) !== twin(best.ref)) ?? null;
  return { best, runnerUp };
};

let base;
let baseReason;

if (requestedBase) {
  if (!git(['rev-parse', '--verify', '--quiet', `${requestedBase}^{commit}`])) {
    fail(`"${requestedBase}" is not a branch or commit here.`);
  }

  base = requestedBase;
  baseReason = 'given as an argument';
} else if (branch === 'main') {
  base = 'HEAD';
  baseReason = 'on main: reviewing uncommitted changes only';
} else {
  const nearest = findNearestBase();

  if (nearest) {
    base = nearest.best.ref;
    baseReason =
      `auto-detected: nearest ancestor branch, ${nearest.best.behind} commit(s) back` +
      (nearest.runnerUp
        ? `; runner-up ${nearest.runnerUp.ref} (${nearest.runnerUp.behind} back)`
        : '');
  } else if (git(['rev-parse', '--verify', '--quiet', 'main'])) {
    base = 'main';
    baseReason = 'fallback: no ancestor branch found';
  } else {
    fail('Could not find a base branch. Pass one: prepare.mjs <base>.');
  }
}

const mergeBase = git(['merge-base', head, base]);
if (!mergeBase) fail(`"${base}" shares no history with HEAD.`);

// ----- Changes -----

// Diffs the working tree against the merge-base. Committed, staged and unstaged changes come
// in one list.
const tracked = (git(['diff', '--name-status', '--no-renames', '-z', mergeBase]) ?? '')
  .split('\0')
  .filter(Boolean);
const files = [];

for (let i = 0; i + 1 < tracked.length; i += 2) {
  files.push({ path: tracked[i + 1], status: STATUS_NAMES[tracked[i]] ?? tracked[i] });
}

const untracked = (git(['ls-files', '--others', '--exclude-standard', '-z']) ?? '')
  .split('\0')
  .filter(Boolean);

for (const path of untracked) {
  files.push({ path, status: 'untracked' });
}

files.sort((a, b) => a.path.localeCompare(b.path));

if (files.length === 0) fail(`Nothing to review: no changes against ${base}.`);

const commits = (git(['log', '--format=%h %s', `${mergeBase}..${head}`]) ?? '')
  .split('\n')
  .filter(Boolean);
const hasUncommitted = Boolean(git(['status', '--porcelain']));

// ----- Output -----

const result = {
  ok: true,
  branch: branch ?? `detached HEAD at ${head.slice(0, 7)}`,
  base,
  baseReason,
  mergeBase,
  commits,
  hasUncommitted,
  files,
  diffCommand: `git diff ${mergeBase}`,
  note: 'git diff covers committed, staged and unstaged changes; read untracked files whole.',
};

console.log(`Reviewing: ${result.branch}${hasUncommitted ? ' + uncommitted changes' : ''}`);
console.log(`Base:      ${base} (${baseReason})`);
console.log(`Changes:   ${files.length} file(s), ${commits.length} commit(s)`);
console.log('\n---JSON---');
console.log(JSON.stringify(result, null, 2));
