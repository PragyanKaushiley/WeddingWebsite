# Pranjal & Urvashi — wedding website

"The Painted Garden" design (crimson and gold), ported from the supplied static HTML/CSS/JS to React.
The look and behaviour are unchanged. The only difference from the original is the structure underneath, which is now ready for a CMS.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
npm run preview  # serve dist/
```

`dist/` is plain static files with relative paths, so it works on any static host (Cloudflare Pages: build `npm run build`, output `dist`).

## How it is organised

```
src/
  content/
    types.ts            SiteContent (all text/links) + PageLayout (ordered sections) types
    site.ts             bundled default content and default section order
    source.ts           loadPage(): THE place to plug in a CMS (currently returns the defaults)
    ContentProvider.tsx useContent() / useLayout() hooks
  components/site/      one component per section + Page (renders the layout through a registry)
  engine/               drapes.ts (curtain intro) and portrait.ts (couple animation), ported as-is
  styles/site.css       the original stylesheet
  assets/               images and fonts (hashed by Vite);  public/assets/ holds icons and the .ics file
```

### Adding a CMS later

Nothing about a CMS is built yet. The seams are in place:

1. **Text and links** live in `defaultContent` (`src/content/site.ts`). Components read them with `useContent()` and hold no copy of their own.
2. **Section order and visibility** live in `defaultLayout`. `Page` renders `layout.filter(visible)` through `sectionRegistry` (`components/site/Page.tsx`), so a CMS can reorder or hide sections.
3. **`loadPage()`** in `src/content/source.ts` is the only function to change: fetch `{ content, layout }` from an API and return it. On failure the site falls back to the bundled defaults.
4. **New section kinds**: add the type to `SectionType`, write the component, register it in `sectionRegistry`.

Not yet content-driven: images (still imported files), Hindi/English and theme switching (this design has neither).

## Notes

- `src/engine/*.ts` are the original rendering engines, kept verbatim and marked `// @ts-nocheck`. React StrictMode is off because they are imperative.
- RSVPs are saved to a Google Sheet (`src/lib/submit.ts`, `apps-script/Code.gs`; setup in `docs/SETUP.md`). Guests can then share the reply on WhatsApp.
- `src/components/ui`, `src/lib` and `src/index.css` (shadcn/Tailwind) are unused by the public page, kept for a future admin panel.
- `docs/archive/jasmine-moon-v1/` keeps notes, text and animation code from the earlier concept.
