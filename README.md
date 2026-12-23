# Pranjal & Urvashi: wedding website

A one-page invitation for 10–11 February 2027 in Saharanpur, in the "Painted Garden" crimson and gold design.
Built with React, TypeScript and Vite. Live at https://pranjal-weds-urvashi.pages.dev.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and build into dist/
npm run preview  # serve dist/
```

## Deploy

**Every push to the default branch (`claude/festive-hamilton-3xug9z`) goes live**, through
`.github/workflows/deploy.yml` (Cloudflare Pages). Work on another branch and open a pull request
if a change should be checked first.

## Where things are

```
src/
  content/
    site.ts          all the text and links, and the order of the sections
    types.ts         the shape of that content
  components/site/   one component per section; Page.tsx puts them together
  engine/            couple animation (portrait.ts) and opening curtains (drapes.ts)
  lib/               RSVP saving, form checks and loading the couple's artwork
  styles/site.css    all the styles
  assets/            images and fonts
public/              icons, calendar file, share picture, not-found page
apps-script/Code.gs  the script behind the RSVP Google Sheet
```

To change wording, dates or events, edit `src/content/site.ts`.

## RSVP

Replies are saved to a Google Sheet, and guests can then share theirs on WhatsApp.
Setup is in [docs/SETUP.md](docs/SETUP.md). The sheet's web app address is in `.env.production`.
`npm run dev` does not read that file, so saving fails locally unless you copy `.env.example`
to `.env` and add an address. A live build or `npm run preview` writes to the real sheet.

## Notes

- `src/engine/*.ts` are marked `// @ts-nocheck` where they were ported as they were. React StrictMode
  is off because the engines are not safe to start twice.
- The couple is drawn from one sheet of parts, `src/assets/couple-rig.webp`; `couple-rig.json` says where each
  part is and `couple-walk.json` holds the recorded steps.
- `couple-standing.webp`, `couple-bless.webp` and `couple-flowers.webp` are the still pictures shown while the
  sheet loads and on devices without WebGL. If the sheet changes, update them to match.
