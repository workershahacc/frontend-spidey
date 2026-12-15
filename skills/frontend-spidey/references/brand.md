# One brand across every page

A site looks like one product when every page draws from the same short lists: a few colours, one or two fonts, one type scale, a few button styles and a few corner sizes. Most "inconsistent" sites do not lack taste; their colours and sizes are typed by hand in each component, so they drift.

## 1. Start from what is used most

Read the report's Brand sheet. The accent colour used most is usually the real brand colour; the button style used most is usually the real main button. Keep those and fold the rest into them. Show the user the proposal first: the brand is their call.

## 2. The short lists

| Token | How many | Notes |
| --- | --- | --- |
| Primary colour | 1 | Main buttons, links, focus rings |
| Supporting colours | 1–2 | Highlights, illustrations, secondary buttons |
| Status colours | 3–4 | Success, warning, danger, info: only for status |
| Greys | 5–7 | Text, muted text, borders, surfaces |
| Fonts | 1–2 | One for headings, one for text, or one for both |
| Type sizes | 5–7 | For example 12, 14, 16, 20, 24, 32, 48px |
| Button variants | 2–3 | Primary, secondary, quiet (text) |
| Corner sizes | 2–3 | Small (inputs), medium (cards), round (pills, avatars) |
| Spacing steps | 6–8 | Multiples of 4px |

Every text and background pair must pass contrast (4.5:1 for normal text).

## 3. Define them once

Where the project keeps its styles decides where the tokens go:

- **Tailwind v4:** an `@theme` block in the main CSS file (`--color-primary`, `--font-sans`, `--radius-md` ...). Then use `bg-primary`, not `bg-[#3b82f6]` or a random palette colour.
- **Tailwind v3:** `theme.extend.colors`, `fontFamily`, `borderRadius` in `tailwind.config.js`. Search the code for arbitrary values (`[#`, `text-[`, `rounded-[`) and palette colours outside the brand (`bg-purple-500` in a blue brand).
- **Plain CSS, CSS modules, Sass:** CSS custom properties on `:root` in the global stylesheet, then `var(--color-primary)` everywhere. Search for hex colours outside that file.
- **Component libraries (shadcn/ui, MUI, Chakra, Mantine):** set their theme once; do not override colours per component.
- **Inline styles in JSX:** move them into the shared components.

## 4. One component per thing

A Button component with a `variant` prop, a Card, an Input, a Heading. Replace hand-made buttons page by page. This is what keeps the brand from drifting again.

## 5. Images and video

AI-generated images and videos are fine, but give them one look: the same colour grading, the same style (photo, 3D, flat illustration), and the brand colours in them. Mixed styles read as mixed brands just as mixed buttons do.

## 6. Confirm

Run frontend-spidey again on the same pages. The Brand sheet's lists should be short, and the "Too many accent colours", "Buttons come in too many styles" and "Pages that use their own colours" findings gone.
