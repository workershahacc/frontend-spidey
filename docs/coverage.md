# What frontend-spidey checks

Every check runs on every page it reaches, at every screen size you choose (default: phone 390×844 and laptop 1366×768). Severity is how much a visitor loses: **critical** (the page is unusable), **high** (a visitor is likely to give up), **medium** (visibly broken), **low** (polish), **info** (worth knowing).

## Per page, per screen size

| Check | Finding | Severity | Standard or threshold |
| --- | --- | --- | --- |
| Viewport tag | Phones show a shrunken desktop page / zoom is blocked | high / medium | [MDN viewport](https://developer.mozilla.org/en-US/docs/Web/HTML/Viewport_meta_tag), WCAG 1.4.4 |
| Sideways scroll | The page scrolls sideways | high | WCAG 1.4.10 Reflow |
| Edge clipping | Content is cut off at the screen edge (names the element) | high | WCAG 1.4.10 |
| Text size | Text under 12px (medium on phones when it is 10% or more of the text); body text under 14px on phones | medium / low | Lighthouse legible-text floor |
| Tap targets | Under 24px and crowded; overlapping; under 24px with room; under 44px | medium / medium / low / info | WCAG 2.5.8, 2.5.5 |
| Images | Broken, stretched (more than 4%), far larger than shown, missing alt | high / medium / low | WCAG 1.1.1 |
| Layout shift | The page jumps while it loads | high above 0.25, medium above 0.1 | [Core Web Vitals CLS](https://web.dev/articles/cls) |
| Contrast | Text hard to read against its background | medium | WCAG 1.4.3 (4.5:1, 3:1 for large text) |
| Covering layers | Sticky bars taking 30% or more of a phone screen; a layer covering over 60% as the page opens | medium | |
| Input zoom | Fields under 16px make iPhones zoom in | low | |
| Clipped text | Text cut off inside its box | medium | |
| Line length | Lines over 115 characters on laptop and desktop | low | |
| Page health | Missing page (404), server error, blank page, script errors, files that failed to load | critical / high / medium | |
| Page basics | Missing title or language; no main heading or several (checked once per page) | low / info | WCAG 2.4.2, 3.1.1 |
| axe-core | Every WCAG 2.0 to 2.2 A/AA and best-practice rule, except the ones above that it would repeat | by axe impact | [axe-core rules](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md) |

## Across the whole site (brand)

| Check | Finding | Threshold |
| --- | --- | --- |
| Accent colours | Too many accent colours | more than 5 |
| Near-duplicates | Colours that are almost the same | CIE Lab distance under 6 |
| Greys | Many shades of grey | more than 8 |
| Page palettes | Pages that use their own colours | 3 or more pages |
| Fonts | Too many fonts (icon fonts excluded) | more than 3 |
| Buttons | Buttons come in too many styles | more than 4 looks |
| Corners | Corners rounded in many different ways | more than 5 radii |
| Headings | Main headings change size from page to page | more than 2 sizes |
| Backgrounds | Page backgrounds differ | more than 1 |
| Shared layout | Pages missing the navigation, header or footer others have | |
| Dead ends | Pages with no links onward | |
| Titles | Pages share the same title | |
| Site icon | No favicon | |

The brand sheet in the report lists what the site uses today, most used first, so a single palette, font pair and button style can be chosen from it.

## Not checked automatically

Listed in every report under **Not checked**: menus, popups, tabs and carousels that open on a tap; forms while typing and their errors; keyboard and screen-reader use; dark mode; real iPhone Safari; animation and motion; whether the design is good. [skills/frontend-spidey/references/by-hand.md](../skills/frontend-spidey/references/by-hand.md) is the checklist for those.
