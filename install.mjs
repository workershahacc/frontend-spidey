#!/usr/bin/env node
// Installs /frontend-spidey and /spidey-eyes for Claude Code on Windows, macOS and Linux. Node 20+.
//   node install.mjs              link both, and the bundled design skills, into ~/.claude/skills/, then install Playwright, Chromium and axe-core (asks first)
//   node install.mjs --core       link only /frontend-spidey and /spidey-eyes, not the bundled design skills
//   node install.mjs --yes        the same without the question
//   node install.mjs --links-only link the commands and install nothing
//   node install.mjs --uninstall  remove the links
// Update: git pull in this folder, then run this again so the pinned packages match.
import { existsSync, lstatSync, mkdirSync, readlinkSync, rmSync, symlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const [major] = process.versions.node.split('.').map(Number);
if (major < 20) {
  console.error(`Node.js 20 or newer is needed; this is ${process.version}. https://nodejs.org`);
  process.exit(1);
}

const { values } = parseArgs({ options: { yes: { type: 'boolean' }, 'links-only': { type: 'boolean' }, core: { type: 'boolean' }, uninstall: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } });
if (values.help) {
  console.log('node install.mjs [--yes] [--links-only] [--core] | --uninstall');
  process.exit(0);
}

// /frontend-spidey finds and fixes; /spidey-eyes finds and asks before changing anything.
const NAMES = ['frontend-spidey', 'spidey-eyes'];
// Design skills bundled from other projects (see CREDITS.md). /frontend-spidey reads them; each is also its own command.
// If you already have one of these names installed, yours is kept.
const BUNDLED = [
  'hallmark', 'frontend-ui-engineering', 'accessibility-engineering', 'visual-testing', 'cross-browser-testing',
  'impeccable', 'ui-ux-pro-max', 'no-slop-ui', 'no-slop-design', 'frontend-design',
  'emil-design-eng', 'review-animations', 'mobile-native', 'fix-layout-shift',
  'design-taste-frontend',
];
const repo = dirname(fileURLToPath(import.meta.url));
const skills = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'skills');
const pairs = NAMES.map((name) => ({ source: join(repo, 'skills', name), link: join(skills, name) }));
const bundled = values.core ? [] : BUNDLED.map((name) => ({ name, source: join(repo, 'skills', name), link: join(skills, name) }));
const script = join(repo, 'skills', 'frontend-spidey', 'scripts', 'spidey.mjs');

/** A link this installer made: a symlink or junction. Anything else at that path is the user's and is left alone. */
const isLink = (path) => {
  try {
    return lstatSync(path).isSymbolicLink();
  } catch {
    return false;
  }
};
const exists = (path) => isLink(path) || existsSync(path);

if (values.uninstall) {
  for (const { link } of pairs) {
    if (isLink(link)) {
      rmSync(link); // removes the link only, never the folder it points to
      console.log(`Removed ${link}`);
    } else if (exists(link)) {
      console.log(`${link} is a real folder, not a link from this installer. Left it alone.`);
    }
  }
  // A bundled skill's link is removed only when it points into this folder; one you installed yourself stays.
  for (const { source, link } of BUNDLED.map((name) => ({ source: join(repo, 'skills', name), link: join(skills, name) }))) {
    if (isLink(link) && resolve(dirname(link), readlinkSync(link)) === resolve(source)) {
      rmSync(link);
      console.log(`Removed ${link}`);
    }
  }
  console.log(`To remove everything, delete this folder too: ${repo}`);
  console.log("Playwright's browser stays in its shared cache; `npx playwright uninstall` in this folder removes it if nothing else uses it.");
  process.exit(0);
}

mkdirSync(skills, { recursive: true });
// Check every place first, so a clash never leaves one command linked and the other not.
const taken = pairs.filter(({ link }) => exists(link) && !isLink(link));
if (taken.length) {
  for (const { link } of taken) console.error(`${link} already exists and is not a link made by this installer. Move it, then run this again.`);
  process.exit(1);
}
for (const { source: from, link } of pairs) {
  if (isLink(link)) {
    if (resolve(dirname(link), readlinkSync(link)) !== resolve(from)) console.log(`Replacing the old link (it pointed to ${readlinkSync(link)})`);
    rmSync(link);
  }
  symlinkSync(from, link, process.platform === 'win32' ? 'junction' : 'dir');
  console.log(`Linked ${link} -> ${from}`);
}
for (const { name, source: from, link } of bundled) {
  if (isLink(link) && resolve(dirname(link), readlinkSync(link)) === resolve(from)) continue; // already linked here
  if (exists(link)) {
    console.log(`Kept your own ${name} at ${link}; /frontend-spidey uses it as it is.`);
    continue;
  }
  symlinkSync(from, link, process.platform === 'win32' ? 'junction' : 'dir');
  console.log(`Linked ${link} -> ${from}`);
}

if (!values['links-only']) {
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  console.log(`\nfrontend-spidey needs a real browser to see pages the way visitors do. In this folder it will:
  1. install the exact versions in package-lock.json from npm: Playwright and axe-core (install scripts off)
  2. download Playwright's Chromium (about 150 MB) into Playwright's shared cache`);
  let go = values.yes;
  if (!go) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    go = /^y(es)?$/i.test((await rl.question('Go ahead? [y/N] ')).trim());
    rl.close();
  }
  if (go) {
    const shell = process.platform === 'win32';
    const ci = spawnSync(npm, ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: repo, stdio: 'inherit', shell });
    if (ci.status !== 0) {
      console.error('npm could not install the packages. Fix the error above, then run this again.');
      process.exit(1);
    }
    const browser = spawnSync(npx, ['playwright', 'install', 'chromium'], { cwd: repo, stdio: 'inherit', shell });
    if (browser.status !== 0) {
      console.error('Chromium did not download. Run `npx playwright install chromium` in this folder to try again.');
      if (process.platform === 'linux') console.error('On Linux, a fresh machine may also need: sudo npx playwright install-deps chromium');
      process.exit(1);
    }
  } else {
    console.log('Nothing installed. Run `node install.mjs` again whenever you like.');
  }
}

console.log('');
spawnSync(process.execPath, [script, 'doctor'], { stdio: 'inherit' });
console.log('\nIn Claude Code, run /frontend-spidey to find and fix, or /spidey-eyes to find and be asked before anything changes.');
