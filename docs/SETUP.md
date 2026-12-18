# Setup & deployment

## Run locally
```bash
npm install
npm run dev
```
Responses are stored in your browser's localStorage until you configure the backend.

## Connect Google Sheets (response storage)
1. Create a new Google Sheet (e.g. "Wedding responses").
2. Extensions → Apps Script. Replace the contents with `apps-script/Code.gs`.
3. Deploy → New deployment → type **Web app**; Execute as **Me**; Who has access **Anyone**.
4. Copy the web-app URL (ends in `/exec`).
5. Locally: `cp .env.example .env` and set `VITE_RESPONSES_URL=<url>`.
   On your host: add the same environment variable in the project settings.
6. Rebuild/redeploy. Submit a test RSVP; a row appears in the `rsvp` tab.

After editing the script you must create a **new deployment version** for changes to go live.

## Deploy
- **Cloudflare Pages / Netlify / Vercel:** connect the GitHub repo; build command
  `npm run build`; output directory `dist`; add `VITE_RESPONSES_URL`.
- **GitHub Pages:** build locally or via Actions and publish `dist`.

## Adding shadcn components
`npx shadcn@latest add dialog accordion carousel ...`
