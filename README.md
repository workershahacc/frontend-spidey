# frontend-spidey

A front-end design check for websites and apps you own, run from [Claude Code](https://claude.com/claude-code).

It adds two commands, `/frontend-spidey` and `/spidey-eyes`. Each one opens **every page of your site, not only the landing page**, in a real browser at phone and laptop size. It tells you in plain words what a visitor sees go wrong, worst first, on which page and which screen, with a screenshot that boxes and numbers each problem. It also checks that all your pages look like one brand. Anything it could not check is listed as not checked, never as fine.

> **No tool can tell you a design is good, and this one does not claim to.** It measures problems that can be measured. A clean report means those checks found nothing, not that nothing is there. Claude's look at the screenshots, and yours on a real phone, cover the rest.

- [What it checks](#what-it-checks)
- [Design skills it brings together](#design-skills-it-brings-together)
- [Install](#install)
- [Use](#use)
- [Reading the report](#reading-the-report)
- [Command-line options](#command-line-options)
- [What it does and does not do](#what-it-does-and-does-not-do)
- [Privacy and network use](#privacy-and-network-use)
- [Develop](#develop)
- [Credits and license](#credits-and-license)

## What it checks

On every page it can reach (through your links and `sitemap.xml`), at every screen size you choose:

| Problem | How |
| --- | --- |
| Phones showing a shrunken desktop page, or blocking zoom | Reads the viewport tag |
| The page scrolling sideways, or content cut off at the screen edge | Measures every element against the screen, and names the one that sticks out |
| Text too small to read, body text too small on phones | Measures the size of every piece of text |
| Buttons and links too small to tap, or overlapping | Measures every tap target against WCAG 2.2 (24px minimum, 44px comfortable) |
| Broken, stretched or oversized images | Compares each picture with how it is shown, and watches the network |
| The page jumping while it loads | Records layout shifts (Core Web Vitals CLS) |
| Text hard to read against its background | Computes WCAG contrast for every piece of text |
| Popups and sticky bars covering the screen | Measures fixed and sticky layers |
| Fields that make iPhones zoom in, text cut off inside its box, lines too long to read | Measures fields, boxes and paragraphs |
| Missing pages, server errors, blank pages, script errors, files that failed to load | Watches every page load |
| Accessibility | Runs [axe-core](https://github.com/dequelabs/axe-core)'s WCAG 2.0 to 2.2 A/AA and best-practice rules |
| **One brand across the site** | Collects every colour, font, button style, corner size and heading size on every page, and flags too many accent colours, near-duplicate shades, too many fonts or button styles, pages that use their own colours, and pages missing the shared navigation |

Then Claude looks at the screenshots for what numbers cannot judge: alignment, spacing, hierarchy, and inner pages that look unfinished next to the landing page. It proposes one brand (colours, fonts, buttons) built from what your site already uses most.

What is checked, against which standard, and at what threshold is in [docs/coverage.md](docs/coverage.md).

## Design skills it brings together

Numbers catch broken layouts; they do not catch a page that looks generated, a component with no focus state, or a Safari-only bug. For that, frontend-spidey bundles fifteen open-source design skills from nine projects, unmodified and under their own licences, and `/frontend-spidey` reads them at the right step. Each also works on its own as a command.

| Skill | From | What `/frontend-spidey` uses it for |
| --- | --- | --- |
| `hallmark` | [Nutlope/hallmark](https://github.com/Nutlope/hallmark) (MIT) | Judging the screenshots against its Floor of tells that make an interface look machine-made, an optional full design audit (`audit`, report only, on your yes), and token formats for the agreed brand |
| `frontend-ui-engineering` | [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) (MIT) | How fixed components are built: responsive, every state, accessible by default |
| `accessibility-engineering` | [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) (MIT) | Keyboard, focus, screen-reader and contrast triage beyond the automatic rules |
| `cross-browser-testing` | [petrkindlmann/qa-skills](https://github.com/petrkindlmann/qa-skills) (MIT) | Safari and iPhone differences |
| `visual-testing` | [petrkindlmann/qa-skills](https://github.com/petrkindlmann/qa-skills) (MIT) | Screenshot tests that keep the fixed pages from breaking again (on your yes, since it adds to your project) |
| `impeccable` | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) (Apache-2.0) | A scored design critique of the screenshots, and its layout, type and polish playbooks when fixing |
| `ui-ux-pro-max` | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (MIT) | UX rules ranked by priority, from accessibility and touch down to charts |
| `no-slop-ui` | [LeoStehlik/no-slop-ui](https://github.com/LeoStehlik/no-slop-ui) (MIT) | Buried actions, hard-to-scan tables and missing states on dashboards, forms and app screens; palettes for the brand |
| `no-slop-design` | [agshinrajabov/no-slop-design](https://github.com/agshinrajabov/no-slop-design) (MIT) | An anti-template checklist to grade the screenshots, and colour and type guides for the brand |
| `frontend-design` | [anthropics/skills](https://github.com/anthropics/skills) (Apache-2.0) | A second opinion on choices that read as templated defaults |
| `emil-design-eng` | [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT) | Press, hover and focus states, popovers and transitions when fixing |
| `review-animations` | [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT) | Reviewing motion, which the script cannot see |
| `mobile-native` | [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT) | The small fixes that make a web page feel right on a phone |
| `fix-layout-shift` | [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT) | Finding the cause of a page that jumps while it loads |
| `design-taste-frontend` | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) (MIT) | Taste Skill's list of tells to judge the screenshots against (see the note below) |

Each bundled folder under `skills/` has an `UPSTREAM.md` naming the exact commit it was copied from, and its licence beside it. During a review, `/frontend-spidey` only reads these skills' guides; their own scripts run only on your yes.

> **About Taste Skill before you install.** `design-taste-frontend` is the full Taste Skill kit, about **120 MB** with its photo and layout library, so the clone is much bigger than the rest of frontend-spidey. Its `SKILL.md` also adds a **Claude Code hook that runs a check at the end of every Claude reply** while the skill is in use. Its authors say the hook only checks pages in a folder where Taste Skill itself started a build ([SECURITY.md](https://github.com/Leonxlnx/taste-skill/blob/033b4aa/SECURITY.md)). `/frontend-spidey` only reads its guide. If you would rather not have it, install with `--core`, or delete the `design-taste-frontend` link from your skills folder after installing.

Two more design projects are recommended but not bundled:

- [design-anti-slop](https://github.com/prathameshagrawal/design-anti-slop): it has no licence, so it cannot be copied here.
- [affectUI](https://github.com/flohoeller/affectui) (MIT): React components for AI-agent products, for building rather than reviewing.

## Install

You need [Node.js](https://nodejs.org) 20 or newer, [Git](https://git-scm.com) and Claude Code.

**macOS or Linux**

```bash
git clone https://github.com/workershahacc/frontend-spidey ~/frontend-spidey && node ~/frontend-spidey/install.mjs
```

**Windows (PowerShell)**, one line at a time:

```powershell
git clone https://github.com/workershahacc/frontend-spidey "$HOME\frontend-spidey"
```

```powershell
node "$HOME\frontend-spidey\install.mjs"
```

The installer links both commands into `~/.claude/skills/` (or `$CLAUDE_CONFIG_DIR/skills`) as `frontend-spidey` and `spidey-eyes`, and the bundled design skills beside them. **Keep the cloned folder**: the links point to it. If a folder named `frontend-spidey` or `spidey-eyes` is already there and was not made by this installer, it stops and changes nothing. If you already have one of the bundled skills installed, yours is kept and used. Add `--core` to link only the two commands. The clone is large, mostly because of Taste Skill: see the note above the Install section before you install.

It then asks before installing what the check needs to see pages like a visitor: [Playwright](https://playwright.dev) and [axe-core](https://github.com/dequelabs/axe-core) at the exact versions in `package-lock.json` (with install scripts off), and Playwright's Chromium browser (about 150 MB). Add `--yes` to skip the question, or `--links-only` to install nothing.

To see what is installed:

```bash
node ~/frontend-spidey/skills/frontend-spidey/scripts/spidey.mjs doctor
```

```powershell
node "$HOME\frontend-spidey\skills\frontend-spidey\scripts\spidey.mjs" doctor
```

### Update and uninstall

- **Update:** run `git pull` in the cloned folder, then `node install.mjs` again so the packages match.
- **Uninstall:** run `node install.mjs --uninstall` in the cloned folder. It removes the links it made (never a folder, and never a skill you installed yourself); then you can delete the cloned folder.

## Use

In Claude Code, from your project's folder:

```text
/frontend-spidey
/frontend-spidey https://your-site.example
/frontend-spidey http://localhost:3000
```

Claude finds your site's address (or asks), runs the checks, looks at every page's screenshots, traces each problem to the component or stylesheet that causes it, and gives you the top three problems first. It proposes one brand for the whole site. It offers to fix what it found: before each fix it asks you, it fixes the shared component or theme rather than one page, and it checks the fix with a new screenshot. It never commits, pushes or deploys for you.

To only see the problems, use `/spidey-eyes`:

```text
/spidey-eyes
/spidey-eyes https://your-site.example
```

It runs the same checks and the same look at the screenshots, lists every problem with the change that would fix it, and changes nothing. At the end it asks which changes to make: all, some by number, or none.

### Pages behind a sign-in

Most of an app lives behind its sign-in page. Sign in once yourself, in a browser window the tool opens, and the session is saved for the check:

```bash
node ~/frontend-spidey/skills/frontend-spidey/scripts/spidey.mjs login https://your-site.example/login
```

Then run with `--session .frontend-spidey/session.json` (Claude does this for you). The session file signs in as you: it stays in the report folder, which git ignores, and you should delete it when you are done. Links that look like actions (log out, delete, cancel, unsubscribe) are never followed.

### Without Claude

The script runs every automatic check on its own:

```bash
node ~/frontend-spidey/skills/frontend-spidey/scripts/spidey.mjs https://your-site.example
```

```powershell
node "$HOME\frontend-spidey\skills\frontend-spidey\scripts\spidey.mjs" https://your-site.example
```

## Reading the report

The report is written to `.frontend-spidey/` in the folder you run it from. That folder carries its own `.gitignore`, so it never gets committed.

- **`report.html`**: open it in a browser. Every page side by side at each screen size, with every problem boxed and numbered on the screenshot, and the brand sheet with colour swatches.
- **`report.md`**: the same, as text:
  - **Worst first:** the top three problems, what a visitor gets, and where.
  - **Pages:** each page and screen size, with its number of problems.
  - **Brand sheet:** the accent colours, greys, fonts, button styles, corner sizes and heading sizes the site uses today.
  - **Findings** by severity (critical, high, medium, low, info), each with the pages and screens it appears on, how sure it is, the fix, and a link explaining why it matters.
  - **Not checked:** pages that did not load, links it did not follow and why, and the checks only a person can do (menus and popups that need a tap, forms while typing, real iPhones). Treat those as unknown, not fine.
- **`report.json`**: everything, for scripts.
- **`screenshots/`**: for each page and size, `-screen.jpg` (the first screen a visitor sees) and `-page.jpg` (the whole page, problems boxed).

## Command-line options

```text
node spidey.mjs <https://your-site or http://localhost:3000 ...> [options]
```

| Option | What it does |
| --- | --- |
| `--devices <list>` | Screen sizes: `small-phone` (360×780), `phone` (390×844), `tablet` (820×1180), `laptop` (1366×768), `desktop` (1920×1080), or `all`. Default `phone,laptop` |
| `--pages <n>` | Most pages to check (default 25) |
| `--per-template <n>` | Most pages that share a template, such as `/blog/<post>` (default 3) |
| `--only` | Check only the addresses given; follow no links |
| `--exclude <regex>` | Skip pages whose path matches, for example `"^/admin"` |
| `--session <file>` | Check signed-in pages with a session saved by `login` |
| `--no-sitemap` | Do not read `sitemap.xml` |
| `--no-axe` | Skip the axe-core accessibility rules |
| `--timeout <ms>` | How long one page may take to load (default 30000) |
| `--wait <ms>` | Extra wait after load, for pages that draw late (default 800) |
| `--out <dir>` | Where to write the report (default `./.frontend-spidey`) |
| `doctor` | Show whether Playwright, its browser and axe-core are installed |
| `login <url>` | Open a visible browser, sign in, and save the session for `--session` |

| Exit code | Meaning |
| --- | --- |
| `0` | No critical or high findings, and every page loaded |
| `1` | Critical or high findings |
| `2` | A page or check did not run (or Playwright is not installed) |
| `64` | The command was refused: a wrong option, or something that is not a web address |

For pull requests, [docs/ci-template.yml](docs/ci-template.yml) is a starting GitHub Actions workflow that builds your site, checks every page and keeps the report.

## What it does and does not do

- **Your own sites only.** Check sites you own or have permission to test.
- **It only reads.** It opens pages and scrolls them. It never clicks, types or sends a form, it blocks every request that is not a GET, and it never follows links that look like actions. One page and one screen size at a time.
- **It sees what Chromium sees.** Phone sizes use a phone's screen, touch and browser identity, but iPhone Safari can still differ. [skills/frontend-spidey/references/by-hand.md](skills/frontend-spidey/references/by-hand.md) is the checklist for a real phone.
- **It does not click.** Open menus, popups, tabs, carousels and anything after a tap are listed as not checked.
- **It does not judge taste.** It measures; Claude's look at the screenshots and yours do the rest.

## Privacy and network use

- No telemetry. Nothing runs by itself, and the skill installs no hooks.
- It never runs your project's install, build or dev-server scripts without asking.
- Network use is limited to: the pages of the sites you ask it to check (and the images, scripts and fonts those pages load); installing Playwright and axe-core from npm and Chromium from Playwright's download server, once, when you agree at install.
- Reports and screenshots stay on your computer, in a folder git ignores.
- The bundled skills add network uses of their own, each only on your yes: `accessibility-engineering`'s audit script downloads `@axe-core/cli` and `pa11y` with `npx`; `hallmark` can generate images through Together AI only when you have set `TOGETHER_API_KEY` and asked it for generated images; `impeccable`'s launcher can download Impeccable's engine program (checked against the checksums shipped with it); `no-slop-design`'s `shoot.py --profile` opens the competitor pages you give it; and Taste Skill's browser checks load whatever the page being checked references.

## Develop

```bash
npm test
```

`npm test` runs this repository's own tests; the bundled skills keep their upstream tests, which are theirs. The end-to-end test runs the real browser against a local site with known problems, and is skipped when Chromium is not installed (`npx playwright install chromium`).

GitHub Actions ([.github/workflows/test.yml](.github/workflows/test.yml)) runs the tests on Windows, macOS and Linux with Node 20 and 24, then installs Chromium and runs every test plus a check of two public sites, and keeps those reports for a week.

```text
install.mjs                   installer for both commands, Playwright, Chromium and axe-core
skills/frontend-spidey/       the /frontend-spidey skill
  SKILL.md                    what Claude does, step by step
  references/                 how to fix each problem, how to unify a brand, and the by-hand checklist
  scripts/spidey.mjs          the automatic checks
  scripts/lib/                crawling, measuring in the browser, analysis, brand, report
skills/spidey-eyes/           the review-only /spidey-eyes skill
skills/<bundled>/             fifteen design skills from other projects, unmodified (see CREDITS.md)
docs/                         coverage and a CI template
tests/                        node:test suite and a fixture site
```

## Credits and license

[MIT](LICENSE) for this repository. It is a sibling of [security-spidey](https://github.com/workershahacc/security-spidey). Every project it bundles, runs, links to or took ideas from is in [CREDITS.md](CREDITS.md), each keeping its own licence.
