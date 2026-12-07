# VoiceOwl campaign site (Cloudflare Worker `yearend`)

The year-end landing page with the video, and the tracking for the campaign mails sent by `../../service/campaign.mjs`.
People are opaque codes (the `Code` column of the git-ignored sheet on the laptop): no email address is ever sent to
Cloudflare or stored there.

Live: `https://yearend.voiceowlai.workers.dev` (account subdomain `voiceowlai`), database D1 `voiceowl-campaign`.

| Route | What it does |
|---|---|
| `/` | The landing page, not counted |
| `/v/<code>?k=<campaign>` | The same page for one person: counts the visit, the video play, how far they watched (25/50/75/100%) and the Book click |
| `/c/<code>/<link>?k=` | Counts a click in the mail, then goes on to the page. Only `video`, `book`, `site`, `linkedin`: never any other address |
| `/o/<code>.gif?k=` | The open pixel |
| `/u/<code>?k=` | Unsubscribe: a page with a button, and one-click unsubscribe from the mail app (RFC 8058). Opening the link alone unsubscribes nobody |

**The stats have no web address.** `node campaign.mjs stats <config>` reads them straight from the D1 database with
this laptop's `wrangler login`, so only someone signed in to the Cloudflare account can see them. They are also in the
dashboard: **Storage & Databases** > **D1** > **voiceowl-campaign** (the `events` table). (A separate stats Worker
behind Cloudflare Access was tried on 2026-12-07 and removed: Access asks for a payment card even on the free plan.)

Hits from mail scanners, link previews and prefetch are saved with `bot = 1` and left out of the counts.
Opens are only a rough guide: Apple Mail loads every image, and some apps block them.

## Set up (done 2026-12-07; for a new machine or account)

Wrangler needs a newer Node.js than this laptop's Node 20, so first, in every terminal you use for these commands:

```bash
cd ~/Desktop/vo_prompts/vo/sales/appointment_agent/campaign/site
export PATH="$(dirname "$(npx -y -p node@22 which node)")":$PATH
```

1. **Cloudflare account** (free plan) at https://dash.cloudflare.com/sign-up. Skip adding a website or domain.
2. **workers.dev subdomain.** Dashboard > **Workers & Pages** > change **Your subdomain**. Recipients see it in links.
3. **Log in from this laptop.** `npm install`, then `npx wrangler login` (approve in the browser). `campaign.mjs stats`
   uses this login too.
4. **Database.** `npx wrangler d1 create voiceowl-campaign`, put the `database_id` it prints into `wrangler.toml`,
   then make the table: `npm run db:remote`.
5. **The video.** Copy the finished video to `public/media/voiceowl-yearend.mp4` (at most 25 MiB per file; not kept
   in git).
6. **Deploy.** `npm run deploy`. It prints the address.

## Use it in a campaign

In the send's `campaign.json`:

```json
"track": { "base": "https://yearend.voiceowlai.workers.dev", "openPixel": true }
```

The video button in the email is `href="{{Video Link}}"`; with tracking on, `campaign.mjs` fills it with that
person's landing page. Then, in `../../service`:

- `node campaign.mjs send <config>` gives every row a code first (the `Code` column), and skips rows marked Unsubscribed.
- `node campaign.mjs stats <config>` reads the counts from the database, prints who opened, clicked, watched and
  unsubscribed, writes `campaign_data/<campaign>/stats.csv` and fills the `Opened`, `Clicked`, `Watched` and
  `Unsubscribed` columns of the sheet.

## Run it on the laptop

```bash
npm run db:local
npm run dev            # http://localhost:8787 (add --inspector-port 9230 if 9229 is taken)
```

Set `"base": "http://localhost:8787"` in a test campaign to try the links. `campaign.mjs stats` always reads the
remote database.
