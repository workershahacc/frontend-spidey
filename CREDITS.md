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

## Front-end design repositories from Het's GitHub stars

To be added. These are the front-end design skills and whole-codebase design review repositories that frontend-spidey brings together. Each will be listed here with its author and licence, and how it is used; any whose licence does not allow reuse will be linked only.
