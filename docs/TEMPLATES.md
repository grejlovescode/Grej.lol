# Adding a template

A template is a React component that draws a `SiteDoc`, plus its CSS and its default look. The editor, onboarding, thumbnails and public pages pick it up from there.

1. **Name it.** Add the slug to `TEMPLATE_SLUGS` in `src/lib/site/options.ts`. TypeScript now points at every place that needs an entry.
2. **Draw it.** Create `src/templates/<slug>/<Name>.tsx` and a `.css` file next to it. Take `TemplateProps`. Use the pieces in `src/templates/shared.tsx`: `visibleSections`, `SectionContent`, `SiteLink`, `ProjectLink`, `Name`, `Views`. They bring click counting, safe links, hints in the editor and the effects.
3. **Give it a look.** Add its colors, fonts, two arrangements and palettes to `TEMPLATES` in `src/templates/themes.ts`. Set `card: true` if it uses the card settings.
4. **Register it** in `src/templates/registry.ts`, and import the CSS in `SiteRenderer.tsx`.
5. **Give it a sample person** in `src/templates/samples.ts`. Invent them.
6. **Let onboarding suggest it.** Add points to the tables in `src/lib/onboarding.ts`, a preset per aesthetic, and one line in `SUITS`.
7. **List it.** Add a migration that inserts the slug into `public.templates`.

## Rules that keep it working

- Size with `cqi` units and `@container`, never `vw` or `@media (width)`. The same component is drawn in a 300-pixel thumbnail.
- One screen is `var(--screen)`, not `100vh`.
- Take every color, font and size from the CSS variables set in `SiteRenderer`, or the controls in the editor will do nothing.
- Put `data-edit="profile"` or `data-edit="section:<id>"` on each part, so a click in the preview opens its settings.
- Put `rv` on what should animate in. The page must be complete without JavaScript.
- Start every class with a prefix of its own.

`npm run test:e2e` has a test that moves every design control and checks that the picture changes. Add your slug to its list.
