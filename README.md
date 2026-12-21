# Pranjal & Urvashi: The Painted Garden

Static wedding site (plain HTML, CSS and JS, no framework) in `site/`:
crimson-and-gold theme, drape intro, interactive couple portrait, countdown, itinerary, venue and airport guide, and an RSVP that opens a pre-filled WhatsApp message.

```bash
npm install
npm run dev        # serves site/ on :5173
npm run build      # copies site/ to dist/
npm run preview    # serves dist/ on :4173
```

Deploy (Cloudflare Pages): build command `npm run build`, output directory `dist`.

Earlier work: the v1 "Jasmine Moon" React site is archived in `docs/archive/jasmine-moon-v1/NOTES.md` (full source in git history at `4e41c66`). The blank React/shadcn base in `src/` is kept for the later CMS/admin work and is not part of the built site.
