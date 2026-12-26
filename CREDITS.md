# Credits

frontend-spidey stands on these projects. Their authors did the hard part.

Apart from the bundled design skills listed below, no source code from them is copied into this repository. Packages are installed from npm at pinned versions and run unmodified; standards and guides are linked. Where a check here was built from another project's ideas or published thresholds, the row says so.

## Run by frontend-spidey

| Project | By | Licence | How it is used here |
| --- | --- | --- | --- |
| [Playwright](https://github.com/microsoft/playwright) | Microsoft | Apache-2.0 | Opens each page in Chromium at each screen size, takes the screenshots |
| [Chromium](https://www.chromium.org) | The Chromium Authors | BSD-3-Clause and others | The browser, downloaded by Playwright at install |
| [axe-core](https://github.com/dequelabs/axe-core) | Deque Systems | MPL-2.0 | Run unmodified in each page for the accessibility rules; its rules link to Deque's explanations |

## Standards and thresholds the built-in checks use

| Source | By | Licence | How it is used here |
| --- | --- | --- | --- |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | W3C | W3C Document License | Contrast (1.4.3), reflow (1.4.10), resize text (1.4.4), target size (2.5.8, 2.5.5), page title (2.4.2), language (3.1.1); "Understanding" pages linked from findings |
| [Cumulative Layout Shift](https://web.dev/articles/cls) | Google (web.dev) | CC BY 4.0 | The 0.1 and 0.25 thresholds for the layout-shift finding; linked |
| [Lighthouse](https://github.com/GoogleChrome/lighthouse) | Google | Apache-2.0 | The idea of a 12px legible-text floor; no code used |
| [MDN Web Docs](https://developer.mozilla.org) | Mozilla and contributors | CC BY-SA 2.5 | Viewport tag, `object-fit` and input-zoom guidance; linked |
| [CIE Lab colour difference](https://en.wikipedia.org/wiki/Color_difference) | CIE | Published standard | How the brand check decides two colours look the same |

## Recommended in the guides (linked, not shipped)

| Project | Licence | Recommended for |
| --- | --- | --- |
| [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/) | Free web tool | Checking colour pairs |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) | MIT | Defining brand tokens in a theme |
| [shadcn/ui](https://github.com/shadcn-ui/ui) | MIT | One set of shared components |

## Bundled design skills

Copied unmodified into `skills/`, each with its licence and an `UPSTREAM.md` naming the commit. Their licences, not this repository's MIT licence, cover those folders.

| Skill | Project | By | Licence | Commit |
| --- | --- | --- | --- | --- |
| `hallmark` | [Nutlope/hallmark](https://github.com/Nutlope/hallmark) | The Hallmark contributors, made by Together AI | MIT | `04977e1` |
| `frontend-ui-engineering` | [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | Addy Osmani | MIT | `57d90c8` |
| `accessibility-engineering` | [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | Addy Osmani | MIT | `57d90c8` |
| `cross-browser-testing` | [petrkindlmann/qa-skills](https://github.com/petrkindlmann/qa-skills) | Petr Kindlmann | MIT | `5087a34` |
| `visual-testing` | [petrkindlmann/qa-skills](https://github.com/petrkindlmann/qa-skills) | Petr Kindlmann | MIT | `5087a34` |
| `impeccable` | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Paul Bakaus and contributors | Apache-2.0 (with its `NOTICE.md`) | `a80f046` |
| `ui-ux-pro-max` | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Next Level Builder | MIT | `6ee57c6` |
| `no-slop-ui` | [LeoStehlik/no-slop-ui](https://github.com/LeoStehlik/no-slop-ui) | Leo Stehlik | MIT | `50a6a72` |
| `no-slop-design` | [agshinrajabov/no-slop-design](https://github.com/agshinrajabov/no-slop-design) | Agshin Rajabov and contributors | MIT | `ae2ecc2` |
| `frontend-design` | [anthropics/skills](https://github.com/anthropics/skills) | Anthropic | Apache-2.0 | `719bc4d` |
| `emil-design-eng` | [emilkowalski/skills](https://github.com/emilkowalski/skills) | Emil Kowalski | MIT | `82d613b` |
| `review-animations` | [emilkowalski/skills](https://github.com/emilkowalski/skills) | Emil Kowalski | MIT | `82d613b` |
| `mobile-native` | [emilkowalski/skills](https://github.com/emilkowalski/skills) | Emil Kowalski | MIT | `82d613b` |
| `fix-layout-shift` | [emilkowalski/skills](https://github.com/emilkowalski/skills) | Emil Kowalski | MIT | `82d613b` |

`no-slop-ui` and `no-slop-design` leave out folders the skills do not read (their CI, screenshots and test prompts); each `UPSTREAM.md` lists them.

## Recommended, not bundled

| Project | Licence | Why it is linked rather than copied |
| --- | --- | --- |
| [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | MIT | About 120 MB with its photo library, and it adds a hook that runs at the end of every Claude turn; better installed on purpose from its own repository |
| [prathameshagrawal/design-anti-slop](https://github.com/prathameshagrawal/design-anti-slop) | None stated | With no licence, it cannot be copied or shared here; read it on GitHub |

## Looked at and left out

These were considered and are not bundled. Each licence would allow reuse; they were left out because they are not front-end design review.

| Project | Licence | Why it is not here |
| --- | --- | --- |
| [MengTo/threeui](https://github.com/MengTo/threeui) | MIT | A 3D UI component catalogue to build with, not a review |
| [h4ckf0r0day/obscura](https://github.com/h4ckf0r0day/obscura) | Apache-2.0 | A headless browser engine; frontend-spidey already renders with Playwright |
| The other skills in addyosmani/agent-skills and petrkindlmann/qa-skills | MIT | General engineering and QA, not design; `mobile-testing` covers native apps, not websites |
| [flohoeller/affectui](https://github.com/flohoeller/affectui) | MIT | React components for AI-agent products, to build with, not a review |
| The other skills in anthropics/skills | Apache-2.0 or source-available | Documents, art, slides and tools, not front-end design review |
| The other skills in emilkowalski/skills | MIT | Building new animations, Swift, React Native and library picks; the four bundled ones are the review and fix skills |
| The other skills in nextlevelbuilder/ui-ux-pro-max-skill | MIT | Banners, slides, logos and brand content, some through paid image APIs |
| `taste-copywriting` in Leonxlnx/taste-skill | MIT | Copywriting, not design |
