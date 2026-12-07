# VoiceOwl campaign site (Cloudflare Worker)

The year-end landing page with the video, and the tracking for the campaign mails sent by
`../../service/campaign.mjs`. People are opaque codes (the `Code` column of the git-ignored sheet on the laptop):
no email address is ever sent to Cloudflare or stored there.

| Route | What it does |
|---|---|
| `/` | The landing page, not counted |
| `/v/<code>?k=<campaign>` | The same page for one person: counts the visit, the video play, how far they watched (25/50/75/100%) and the Book click |
| `/c/<code>/<link>?k=` | Counts a click in the mail, then goes on to the page. Only `video`, `book`, `site`, `linkedin`: never any other address |
| `/o/<code>.gif?k=` | The open pixel |
| `/u/<code>?k=` | Unsubscribe: a page with a button, and one-click unsubscribe from the mail app (RFC 8058). Opening the link alone unsubscribes nobody |
| `/stats?k=<campaign>` | Counts per campaign and per code. Needs `STATS_TOKEN`; JSON, or a table with `&format=html` |

Hits from mail scanners, link previews and prefetch are saved with `bot = 1` and left out of the counts.
Opens are only a rough guide: Apple Mail loads every image, and some apps block them.

Files: `src/index.js` (the Worker), `public/` (page, logo, video), `schema.sql` (the D1 table), `wrangler.toml`.

## Set it up (once)

Wrangler needs Node.js 22 or newer. This laptop has Node 20, so put Node 22 first on the PATH for these commands:
`export PATH="$(dirname "$(npx -y -p node@22 which node)")":$PATH`.

1. **Cloudflare account.** Sign up at https://dash.cloudflare.com/sign-up (the free plan is enough).
2. **Log in from this folder.** `npm install`, then `npx wrangler login`. It opens the browser; approve it.
3. **Database.** `npx wrangler d1 create voiceowl-campaign`. Paste the `database_id` it prints into `wrangler.toml`,
   then make the table: `npm run db:remote`.
4. **Stats password.** `npx wrangler secret put STATS_TOKEN` and type a long random password
   (`openssl rand -base64 24` makes one). Put the same value in `../../service/.env` as `CAMPAIGN_STATS_TOKEN=...`.
5. **The video.** Copy the finished video to `public/media/voiceowl-yearend.mp4` (at most 25 MB per file; not kept in
   git). Replace `public/media/poster.svg` with a frame of it if you like.
6. **Deploy.** `npm run deploy`. It prints the address, `https://voiceowl-campaign.<your-subdomain>.workers.dev`.

**Address: workers.dev or our own domain.** The workers.dev address works at once. A link on our own domain, such as
`https://go.voiceowl.ai`, looks more trustworthy in a mail and is less likely to be marked as spam, but voiceowl.ai's
DNS has to be on Cloudflare (or a CNAME added) first. Then: Cloudflare dashboard > Workers > voiceowl-campaign >
Settings > Domains & Routes > Add custom domain.

## Use it in a campaign

In the send's `campaign.json`:

```json
"track": { "base": "https://voiceowl-campaign.<your-subdomain>.workers.dev", "openPixel": true }
```

The video button in the email is `href="{{Video Link}}"`; with tracking on, `campaign.mjs` fills it with that
person's landing page. Then, in `../../service`:

- `node campaign.mjs send <config>` gives every row a code first (the `Code` column), and skips rows marked Unsubscribed.
- `node campaign.mjs stats <config>` fetches the counts, prints who opened, clicked, watched and unsubscribed, writes
  `campaign_data/<campaign>/stats.csv` and fills the `Opened`, `Clicked`, `Watched` and `Unsubscribed` columns of the sheet.
- The stats page in a browser: `https://<site>/stats?k=<campaign>&format=html&t=<STATS_TOKEN>`.

## Run it on the laptop

```bash
printf 'STATS_TOKEN=local-test-token\n' > .dev.vars     # git-ignored
npx wrangler d1 execute voiceowl-campaign --local --file schema.sql
npx wrangler dev --local                                 # http://localhost:8787
```

Set `"base": "http://localhost:8787"` in a test campaign to try the links.
