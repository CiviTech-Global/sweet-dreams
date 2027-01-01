// Puts .preview/out on the gh-pages branch as a single commit, replacing the previous preview. No other branch is touched.
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
const out = '.preview/out';
if (!existsSync(`${out}/index.html`)) throw new Error('Run npm run preview:build first.');
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const remote = git('remote', 'get-url', 'origin'),
  from = git('rev-parse', '--short', 'HEAD'),
  name = git('config', 'user.name'),
  email = git('config', 'user.email');
const there = (...a) =>
  execFileSync(
    'git',
    [
      '-C',
      out,
      '-c',
      `user.name=${name}`,
      '-c',
      `user.email=${email}`,
      '-c',
      'core.autocrlf=false',
      '-c',
      'core.safecrlf=false',
      ...a,
    ],
    { stdio: 'inherit' },
  );
rmSync(`${out}/.git`, { recursive: true, force: true });
there('init', '-q', '-b', 'gh-pages');
there('add', '-A');
there('commit', '-q', '-m', `Static preview built from ${from}`);
there('push', '--force', remote, 'gh-pages');
