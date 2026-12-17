// Run from the repository root. Only --publish writes to the remote.
import {execFileSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';

const mode = process.argv[2] ?? '--audit';
if (process.argv.length > 3 || !['--audit', '--publish', '--verify'].includes(mode)) {
  throw Error('Usage: node tools/release.mjs [--audit | --publish | --verify]');
}

const run = (program, ...args) => execFileSync(program, args, {
  encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'inherit']
}).trimEnd();
const git = (...args) => run('git', ...args);
const node = (...args) => execFileSync(process.execPath, args, {stdio:'inherit'});
const candidate = git('rev-parse', '--verify', 'HEAD');
const repository = 'GeorgeFejer91/GermanySimulator';
const destinations = [git('remote', 'get-url', 'origin'), git('remote', 'get-url', '--push', '--all', 'origin')];
for (const url of destinations) {
  const name = url.replace(/^(https:\/\/github\.com\/|git@github\.com:)/i, '').replace(/\.git$/, '');
  if (name.toLowerCase() !== repository.toLowerCase()) throw Error('Check origin for ' + repository);
}

function audit() {
  const issues = [];
  git('fetch', 'origin', 'refs/heads/main:refs/remotes/origin/main');
  const main = git('rev-parse', 'origin/main');
  console.log('Candidate', candidate, 'origin/main', main);
  const ahead = git('rev-list', '--count', main + '..' + candidate);
  console.log(ahead, 'commits awaiting publication');
  if (git('rev-list', '--count', candidate + '..' + main) !== '0') {
    issues.push('Integrate latest origin/main and repeat validation.');
  }
  const branches = git('for-each-ref', '--no-merged=' + candidate, '--format=%(objectname:short) %(refname:short)', 'refs/heads');
  if (branches) issues.push('Local branches outside this candidate:\n' + branches);

  // A concurrent feature may still be under construction. Only the exact
  // candidate can defer a separate, named worktree at its reviewed base.
  // Advancing its branch, or creating another release, invalidates the note.
  const unfinished = git('show', '-s', '--format=%(trailers:key=In-progress-worktree,valueonly)', candidate).split('\n');
  const current = git('rev-parse', '--show-toplevel');
  for (const record of git('worktree', 'list', '--porcelain', '-z').split('\0\0')) {
    if (!record) continue;
    const [location, head, ...metadata] = record.split('\0');
    const directory = location.slice('worktree '.length);
    const tip = head.slice('HEAD '.length);
    if (metadata.includes('detached') && git('rev-list', '--count', candidate + '..' + tip) !== '0') {
      issues.push('Detached work outside this candidate: ' + directory + ' ' + tip);
    }
    const changes = git('--no-optional-locks', '-C', directory, 'status', '--porcelain', '--untracked-files=normal');
    if (!changes) continue;
    const branch = metadata.find(field => field.startsWith('branch refs/heads/'))?.slice(7);
    if (directory !== current && branch && unfinished.includes(branch + ' ' + tip)) {
      console.warn('Unfinished work remains outside this release:', directory, tip, '\n' + changes);
    } else issues.push('Pending changes in ' + directory + '\n' + changes);
  }

  for (const entry of git('stash', 'list', '--format=%H %s').split('\n').filter(Boolean)) {
    const sha = entry.split(' ')[0];
    const review = git('log', '-1', '--format=%h', '--grep=^Reviewed-stash: ' + sha + '$', candidate);
    if (review) console.log('Stash', sha, 'accounted for in', review);
    else issues.push('Review stash including staged and untracked paths: ' + entry);
  }
  if (issues.length) throw Error(issues.join('\n'));
  if (git('rev-parse', 'HEAD') !== candidate) throw Error('HEAD moved during the audit');
  return main;
}

async function verify() {
  // Select this commit's push, even when another release is already queued.
  for (let attempt = 0; attempt < 400; attempt++) {
    const [job] = JSON.parse(run('gh', 'run', 'list', '--repo', repository,
      '--workflow', 'pages.yml', '--branch', 'main', '--commit', candidate,
      '--limit', '1', '--json', 'status,conclusion,url'));
    if (job?.status === 'completed') {
      if (job.conclusion !== 'success') throw Error(job.conclusion + ' ' + job.url);
      if (git('ls-remote', 'origin', 'refs/heads/main').split(/\s/)[0] !== candidate) {
        throw Error('Remote main moved. Recheck the new release before closing.');
      }
      // A completed workflow alone cannot establish what the public URL serves.
      if (mode === '--verify') {
        if (git('status','--porcelain') || git('rev-parse','HEAD') !== candidate) {
          throw Error('Verify from the clean deployed checkout.');
        }
        node('tools/build-level-pages.mjs');
      }
      node('tools/verify-pages.mjs', 'output/site');
      console.log('Deployed', candidate, job.url);
      return;
    }
    if (attempt % 4 === 0) console.log(job?.status ?? 'Waiting for Pages', job?.url ?? candidate);
    await delay(15000);
  }
  throw Error('Pages has not completed for ' + candidate);
}

if (mode !== '--verify') {
  const main = audit();
  if (mode === '--publish') {
    git('diff', '--check', main, candidate);
    node('tools/curate-voice-library.mjs', '--check');
    node('--test', 'tests/street-voice-controls.test.mjs', 'tests/street-speech-actor.test.mjs',
      'tests/living-grass.test.mjs');
    node('--test', 'tests/conversation-camera.test.mjs', 'tests/street-character-portrait.test.mjs',
      'tests/street-painted-occlusion.test.mjs', 'tests/neighbor-sprites.test.mjs');
    node('tools/build-level-pages.mjs');
    node('tools/check-speakers.mjs', 'output/site');
    // Recheck local edits and the remote after the browser suite.
    if (audit() !== candidate) git('push', 'origin', candidate + ':refs/heads/main');
  }
}
if (mode !== '--audit') await verify();
