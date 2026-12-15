# Fixing what frontend-spidey found

Fix at the source. Most findings repeat across pages because they come from one shared component, layout or theme value. Fix it there once.

## The loop

1. Pick one finding, worst first.
2. Find the code: search the project for the selector's classes or id from the report. In React, Vue or Svelte, find the component that renders that element.
3. Make the smallest change that fixes it. Prefer the shared component, the layout, or a theme value over a one-page override.
4. If the project has a dev server, ask before starting it, then rerun only the affected pages and sizes:
   `node spidey.mjs http://localhost:3000/page --only --devices phone,laptop`
5. Open the new screenshot next to the old one. The finding should be gone and nothing else should have moved.
6. Run the project's own checks (lint, type check, tests) if the user agrees.
7. Leave committing, pushing and deploying to the user.

Keep a copy of the first report (`.frontend-spidey` is overwritten each run; pass `--out .frontend-spidey/after` for the rerun) so before and after can be compared.

## Recipes

### The page scrolls sideways / content is cut off

The report names the element that sticks out and by how many pixels.

- Images, video, iframes, embeds: `max-width: 100%; height: auto;` (Tailwind: `max-w-full h-auto`).
- A fixed width (`width: 600px`, `w-[600px]`, `min-width`): use `width: 100%; max-width: 600px;` or `width: min(600px, 100%)`.
- Long words, URLs, emails: `overflow-wrap: anywhere;` (Tailwind: `break-words` or `[overflow-wrap:anywhere]`).
- A row of items that does not wrap: add `flex-wrap: wrap`, or stack it on small screens (`flex-col sm:flex-row`).
- Tables: wrap in a container with `overflow-x: auto` so only the table scrolls.
- A grid with fixed columns: `grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr))`, or one column below `sm`.
- `100vw` widths include the scrollbar on desktop: use `100%`.
- Negative margins or `translateX` on decorative shapes: clip them inside their own section (`overflow: hidden` on that section, not on `body`).

Do not "fix" it with `overflow-x: hidden` on `html` or `body`. That hides the content instead of fitting it, and frontend-spidey reports it as cut off.

### Phones show a shrunken desktop page

Add to every page's `<head>` (in Next.js the default layout does this; in plain HTML or some templates it is missing):

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

Never add `maximum-scale=1` or `user-scalable=no`.

### Text too small / body text small on phones

- Base size 16px: `html { font-size: 100%; }` and sizes in `rem`.
- Small print, captions and labels: 12px (`0.75rem`) at the very least; 14px is safer.
- Form fields at 16px on phones, or iPhones zoom in when tapped.

### Tap targets too small or overlapping

- At least 24×24px, ideally 44×44px. Add padding to the link or button itself (not a bigger icon inside a small box): `padding: 12px` or `min-height: 44px; min-width: 44px;`.
- Icon-only buttons: give the button the size, keep the icon small.
- Leave at least 8px between neighbouring targets.
- Overlaps usually come from `position: absolute` or negative margins: lay the items out with flex or grid and `gap`.

### Broken, stretched or oversized images

- Broken: open the address in the report. Usually a wrong path, a case-sensitive file name that worked on a Mac but not on the server, or a file missing from the deploy.
- Stretched: set width only and `height: auto`, or keep both and add `object-fit: cover`.
- Oversized: use the framework's image component (Next.js `<Image>`, Astro `<Image>`, Nuxt `<NuxtImg>`) or `srcset` and `sizes`.

### The page jumps while it loads (layout shift)

- Give every image and video `width` and `height` attributes, or `aspect-ratio`.
- Reserve space for anything that arrives late: banners, embeds, ads, cookie bars (or overlay them instead of pushing content).
- Web fonts: `font-display: optional`, or a fallback font adjusted to the same size (Next.js `next/font` does this).

### Low contrast

Fix it in the palette, not per element: darken the grey used for text until it reaches 4.5:1 on its background (3:1 for text 24px and over, or 19px bold). Check pairs with the WebAIM contrast checker.

### Popups and sticky bars

- Cookie banners and newsletter popups: a small bar at the bottom, not a full-screen layer, and one tap to close.
- Sticky headers on phones: 56–64px at most; hide on scroll down and show on scroll up; never two sticky bars stacked.

### Missing page, script errors, files that did not load

Open the page with the browser's developer tools (Console and Network tabs) and fix from the first error down. A 404 for a page usually means a link to a route that was renamed: fix the link or add a redirect.

### Accessibility findings from axe-core

Each links to its rule on Deque's site, which explains the fix. The usual ones: buttons and links without a name (add text or `aria-label`), form fields without a label, skipped heading levels, missing landmarks (`<main>`, `<nav>`).

### Brand findings

See `brand.md`.
