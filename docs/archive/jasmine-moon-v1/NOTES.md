# "Beneath a Jasmine Moon" v1: what was built and fixed

Full source of this version is in git history at commit `4e41c66` on `claude/festive-hamilton-3xug9z`
(`git checkout 4e41c66 -- src public` restores it, images included). This folder keeps the parts worth reusing as plain text:
all copy in English and Hindi (`translations.ts.txt`), the whole stylesheet with theme tokens and animation keyframes
(`index.css.txt`), the door splash and the hero stage.

## Content (couple, dates, venue)
Pranjal & Urvashi. 10-11 Feb 2027. City Convention Centre, Dehradun Road, Kailashpur, Saharanpur, UP.
Maps: https://maps.app.goo.gl/YwFnbME9Dq5v9kdW9. Countdown target: 10 Feb 2027 18:00 IST (Sagai).
Events: Day 1 (10 Feb): Sagai (evening), Cocktail (night). Day 2 (11 Feb): Haldi (morning, poolside Aquamarine deck),
Mandha & lunch (afternoon, indoors), Varmala & dinner (evening, lawn + indoors), Pheras (late night, lawn).
Order of sections: splash, hero, countdown, marquee strip, invitation, itinerary, good-to-know carousel, venue, FAQ, RSVP (tabs: RSVP / Travel / Contact), footer.

## Decisions that came from the user
- Mobile first. Light and dark themes (dark = Jasmine Moon navy/lavender/gold, light = Jasmine Day ivory/dusty rose/brass). Follows system preference, remembered.
- English / Hindi toggle (Hindi copy written by Claude, needs a fluent reviewer). Devanagari fonts and numerals.
- Stay is provided for ALL guests; hotel and room allotment not decided yet, shared later. Travel/pick-up from nearest airport or station, or the guest's arrival point, where possible. Travel form asks arrival point/date/time/flight or train no., pickup and drop checkboxes, stay needs.
- Light-theme hero uses a DAYTIME courtyard (night art recoloured: blue sky, peach horizon, no moon/stars/fireflies), couple cut-out unchanged.
- Door-opening splash, then hero eases into focus. Scroll / swipe / wheel / Page Down / Escape also open the doors.
- Forms are in TEST MODE (DEMO_SUBMIT in config/site.ts): button click alternates success and error toasts, nothing is sent.
- Deferred by the user: Google Sheets hookup (Apps Script receiver in apps-script/Code.gs), Cloudflare Pages deploy, Unsplash/Pexels images.

## Animations used
- Splash: two arched, latticed doors (CSS perspective, rotateY +/-112deg from outer hinges, 1.7s cubic-bezier(.77,0,.175,1)); names on a solid arched plaque so text never collides with the lattice; staggered tw-animate entrances; hero behind starts scale 1.22 + blur 10px and animates to sharp over 1.9s.
- Hero: word-by-word blur-in names; canvas sprite-atlas scenes (bless / flowers / twirl, 2x2 atlas of 600x400 cells, cross-fade with 'lighter' blend); CSS ambient effects: moon halo breathing, drifting mist, fireflies, shooting stars, floating petals, petal shower, blessing light, dance lights; pause button; all off under reduced motion.
- Scroll: top progress bar, Reveal (fade+slide, once), SplitWords headline blur-in, RevealImage (clip-path wipe + zoom), parallax on invitation image, rotating jasmine, itinerary timeline line that draws on scroll, marquee strip, countdown digits that roll.
- shadcn pieces: Accordion (FAQ), Carousel (+dots), Sheet (mobile menu), Tabs, Tooltip, Card, Badge, Select, RadioGroup, Checkbox, Sonner toasts (typed colours, below header), tw-animate-css classes (animate-in fade-in slide-in-from-* zoom-in-* duration-* delay-*).
- Collapse: grid-rows 0fr->1fr height reveal for form sections.
- Mobile sticky RSVP bar (spring in/out, hidden near top and inside RSVP).

## Bugs fixed (keep these lessons)
- Header resized on language toggle: fixed-width language button, 3-column grid header, constant 1px border (transparent when not scrolled).
- Layout shift on clicks: reserve one line per form field for error/hint, no form reset after submit (button shows "Response sent"), height-animated reveals, scrollbar-gutter: stable plus neutralised Radix scroll-lock padding, reserved hero caption height, 24px+ hit areas.
- Old-style numerals read "IO"/"II": body uses lining-nums + tabular digits for countdown.
- Splash text collided with doors: plaque behind text.
- Accessibility (axe-core 4, WCAG 2.2 AA): no aria-label on spans (sr-only text instead), light-theme gold darkened to #76571f for contrast, inactive tab text uses muted-foreground, carousel dots 24px targets, skip link, inert page behind splash, single h1.
- Toasts: top-center under the header, fixed width, green/red with theme-aware tones.
- Footer: centred stack.
- Testing method: Playwright (iPhone 13/SE, 320-1920px), axe-core run from outside the repo.
