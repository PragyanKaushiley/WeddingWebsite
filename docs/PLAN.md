# Wedding website: plan

## Goals
A fast, beautiful, mobile-first one-page wedding site that costs nothing to host and
collects guest responses (RSVP, travel details, messages) with no server to maintain.

## Stack
| Concern | Choice | Why |
|---|---|---|
| Framework | React 19 + TypeScript + Vite | Static build, fast dev loop |
| Styling | Tailwind CSS v4 + design tokens in `src/index.css` | Re-theme the whole site by editing a few colour variables |
| UI | shadcn/ui (new-york, stone) on Radix | Accessible primitives, source lives in the repo |
| Animation | `motion` (scroll fade-ins, hero entrance) + `tw-animate-css` | Light, declarative |
| Forms | react-hook-form + zod | Validation shared by UI and types |
| Toasts | sonner (via shadcn) | Submission feedback |
| Fonts | Fontsource (self-hosted Inter + Cormorant Garamond) | No third-party requests |

## Architecture
```
src/config/site.ts      names, date, venue: edit here first
src/components/ui/      shadcn components (add more: npx shadcn@latest add <name>)
src/components/sections Hero, Story, Details, Respond: one file per page section
src/components/forms    RsvpForm, TravelForm, MessageForm
src/lib/schemas.ts      zod schemas / form types
src/lib/submit.ts       the ONLY place that knows where responses are stored
apps-script/Code.gs     Google Sheets receiver (free backend)
```

## Saving responses
`submitResponse(kind, data)` POSTs JSON to a Google Apps Script web app, which appends a
row to a Google Sheet (one tab per form: rsvp, travel, message). Free, you own the data,
and you can read it in Sheets. With no `VITE_RESPONSES_URL` set (local dev), responses go
to `localStorage` so the flow can be tested offline. Swapping to Supabase/Formspree later
means editing `submit.ts` only.

Trade-offs: the endpoint URL is public (anyone could post junk). Mitigations: validation on
both ends, formula-escaping in the script; add a honeypot/rate limit later if needed.

## Hosting (all free)
Cloudflare Pages, Netlify or Vercel: build `npm run build`, output `dist`, env var
`VITE_RESPONSES_URL`. GitHub Pages also works (`base: './'` is already set).

## Roadmap (next steps, once details are decided)
1. Real content, photos and palette; hero image/background.
2. Schedule/timeline, travel & accommodation info, FAQ, registry, gallery sections.
3. Optional: guest-list/invite-code gate, per-guest RSVP via personalised link,
   email confirmation, dark mode, i18n, custom domain.
