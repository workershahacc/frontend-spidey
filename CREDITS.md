# Credits

frontend-spidey stands on these projects. Their authors did the hard part.

No source code from them is copied into this repository. Packages are installed from npm at pinned versions and run unmodified; standards and guides are linked. Where a check here was built from another project's ideas or published thresholds, the row says so.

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

## Looked at and left out

These were considered and are not bundled. Each licence would allow reuse; they were left out because they are not front-end design review.

| Project | Licence | Why it is not here |
| --- | --- | --- |
| [MengTo/threeui](https://github.com/MengTo/threeui) | MIT | A 3D UI component catalogue to build with, not a review |
| [h4ckf0r0day/obscura](https://github.com/h4ckf0r0day/obscura) | Apache-2.0 | A headless browser engine; frontend-spidey already renders with Playwright |
| The other skills in addyosmani/agent-skills and petrkindlmann/qa-skills | MIT | General engineering and QA, not design; `mobile-testing` covers native apps, not websites |
