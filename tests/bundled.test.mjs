import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const ours = new Set(['frontend-spidey', 'spidey-eyes']);
const bundled = readdirSync(join(root, 'skills')).filter((d) => !ours.has(d));

test('every bundled skill keeps its licence, its source note and a credit', () => {
  const credits = readFileSync(join(root, 'CREDITS.md'), 'utf8');
  const installer = readFileSync(join(root, 'install.mjs'), 'utf8');
  assert.ok(bundled.length >= 1);
  for (const name of bundled) {
    const dir = join(root, 'skills', name);
    assert.ok(existsSync(join(dir, 'SKILL.md')), `${name}: SKILL.md`);
    const licence = ['LICENSE', 'LICENSE.txt'].map((f) => join(dir, f)).find((f) => existsSync(f));
    assert.ok(licence, `${name}: LICENSE`);
    assert.match(readFileSync(licence, 'utf8'), /MIT License|Apache License/, `${name}: LICENSE`);
    const upstream = readFileSync(join(dir, 'UPSTREAM.md'), 'utf8');
    const [, repo] = upstream.match(/github\.com\/([\w.-]+\/[\w.-]+)\)/) || [];
    assert.ok(repo, `${name}: UPSTREAM.md names its repository`);
    assert.ok(credits.includes(repo), `${name}: ${repo} is credited`);
    assert.ok(installer.includes(`'${name}'`), `${name}: the installer links it`);
  }
});

test('the skill files point only at skills that exist beside them', () => {
  for (const skill of ['frontend-spidey', 'spidey-eyes']) {
    const text = readFileSync(join(root, 'skills', skill, 'SKILL.md'), 'utf8');
    for (const [, name] of text.matchAll(/\$\{CLAUDE_SKILL_DIR\}\/\.\.\/([\w-]+)\//g)) assert.ok(existsSync(join(root, 'skills', name, 'SKILL.md')), `${skill} mentions ${name}`);
  }
});
