import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../skills/frontend-spidey/scripts/spidey.mjs', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });

test('refused commands exit 64 before opening a browser', () => {
  for (const args of [[], ['ftp://x.test'], ['not-a-site'], ['https://x.test', '--devices', 'watch'], ['https://x.test', '--pages', '0'], ['https://x.test', '--exclude', '('], ['https://x.test', '--session', '/no/such/file.json'], ['https://x.test', '--nope'], ['login']]) {
    const r = run(...args);
    assert.equal(r.status, 64, `${args.join(' ')}: ${r.stderr}`);
    assert.match(r.stderr, /Usage:/);
  }
});

test('--help prints the usage', () => {
  const r = run('--help');
  assert.equal(r.status, 0);
  assert.match(r.stdout, /--devices <list>/);
});

test('doctor lists Node, Playwright, Chromium and axe-core', () => {
  const r = run('doctor');
  assert.ok([0, 2].includes(r.status));
  for (const name of ['Node.js', 'Playwright', 'Chromium', 'axe-core']) assert.match(r.stdout, new RegExp(name));
});
