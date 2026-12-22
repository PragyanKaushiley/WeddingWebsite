# Setup & deployment

## Run locally
```bash
npm install
npm run dev
```

## Connect the Google Sheet (RSVP storage)
1. Create a new Google Sheet, for example "Wedding RSVPs".
2. In the sheet, open **Extensions → Apps Script**. Replace everything with `apps-script/Code.gs` and save.
3. **Deploy → New deployment → Web app**. Set *Execute as* to **Me** and *Who has access* to **Anyone**. Approve the permission prompt.
4. Copy the web app URL (it ends in `/exec`).
5. Put the URL in `.env.production` as `VITE_RESPONSES_URL`, then commit.
6. After the next deploy, send a test RSVP; a row appears in the `rsvp` tab.

`npm run dev` does not read `.env.production`. To save from a local copy, `cp .env.example .env` and put the URL there.

After editing the script, use **Deploy → Manage deployments → Edit → New version**, which keeps the same URL.

## Deploy
Every push to the default branch builds and publishes to Cloudflare Pages (`.github/workflows/deploy.yml`).
