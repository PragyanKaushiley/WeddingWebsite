# Pranjal & Urvashi: Beneath a Jasmine Moon

Mobile-first wedding website. React 19 + Vite + TypeScript + Tailwind v4 + shadcn/ui + motion.

- **Themes:** Jasmine Moon (dark) and Jasmine Day (light). Follows the system setting, remembered per guest.
- **Languages:** English / Hindi toggle (`src/i18n/translations.ts`), with Devanagari fonts.
- **Animation:** scroll reveals, word-by-word headlines, parallax, drawing timeline line, marquee, animated countdown,
  and the interactive moonlit couple (bless / flowers / twirl). All respect `prefers-reduced-motion`.
- **Responses:** RSVP (per-celebration), travel details and messages are saved to a Google Sheet
  (see [docs/SETUP.md](docs/SETUP.md)); without `VITE_RESPONSES_URL` they go to localStorage for testing.

```bash
npm install && npm run dev
```

Edit copy in `src/i18n/translations.ts`, dates/links in `src/config/site.ts`, colours in `src/index.css`.
Plan: [docs/PLAN.md](docs/PLAN.md).
