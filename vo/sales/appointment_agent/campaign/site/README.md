# VoiceOwl campaign site (two Cloudflare Workers)

The year-end landing page with the video, the tracking for the campaign mails sent by `../../service/campaign.mjs`,
and the stats. People are opaque codes (the `Code` column of the git-ignored sheet on the laptop): no email address
is ever sent to Cloudflare or stored there.

| Worker | Address | Who sees it |
|---|---|---|
| `yearend` (this folder: `src/`, `public/`) | `https://yearend.<subdomain>.workers.dev` | Recipients: the page, the links, the pixel |
| `voiceowl-stats` (`stats/`) | `https://voiceowl-stats.<subdomain>.workers.dev` | Only you: Cloudflare Access (your email) **and** the stats password |

Both use the same D1 database, `voiceowl-campaign`. `src/shared.js` holds what both need.

**yearend** routes:

| Route | What it does |
|---|---|
| `/` | The landing page, not counted |
| `/v/<code>?k=<campaign>` | The same page for one person: counts the visit, the video play, how far they watched (25/50/75/100%) and the Book click |
| `/c/<code>/<link>?k=` | Counts a click in the mail, then goes on to the page. Only `video`, `book`, `site`, `linkedin`: never any other address |
| `/o/<code>.gif?k=` | The open pixel |
| `/u/<code>?k=` | Unsubscribe: a page with a button, and one-click unsubscribe from the mail app (RFC 8058). Opening the link alone unsubscribes nobody |

There is no `/stats` on `yearend` (404).

**voiceowl-stats** has one route, `GET /stats?k=<campaign>`: JSON, or a table with `&format=html`. It needs
`STATS_TOKEN`, and sits behind Cloudflare Access. Access can lock a Worker's whole workers.dev address but not one
path on it, which is why the stats are a Worker of their own.

Hits from mail scanners, link previews and prefetch are saved with `bot = 1` and left out of the counts.
Opens are only a rough guide: Apple Mail loads every image, and some apps block them.

## Set it up (once)

Checked against Cloudflare's docs of November/December 2026; button names in the dashboard may differ slightly.

Wrangler needs a newer Node.js than this laptop's Node 20, so first, in every terminal you use for these commands:

```bash
cd ~/Desktop/vo_prompts/vo/sales/appointment_agent/campaign/site
export PATH="$(dirname "$(npx -y -p node@22 which node)")":$PATH
```

1. **Cloudflare account.** Sign up at https://dash.cloudflare.com/sign-up (the free plan is enough). If it asks
   you to add a website or domain, skip it: we don't need one.
2. **Your workers.dev subdomain.** Dashboard > **Workers & Pages** > **Change** next to **Your subdomain**. Links
   will read `https://yearend.<subdomain>.workers.dev/...`, so recipients see it.
3. **Log in from this laptop.** `npm install`, then `npx wrangler login`. It opens the browser; approve it.
4. **Database.** `npm run db:create` (`wrangler d1 create voiceowl-campaign --update-config`): it writes the
   database id into `wrangler.toml`. Copy the same `database_id` into `stats/wrangler.toml`. Then make the table:
   `npm run db:remote`.
5. **Stats password, on the stats Worker only.** `npm run secret:stats` and type a long random password
   (`openssl rand -base64 24` makes one). Put the same value in `../../service/.env` as `CAMPAIGN_STATS_TOKEN=...`.
6. **The video.** Copy the finished video to `public/media/voiceowl-yearend.mp4` (at most 25 MiB per file; not kept
   in git).
7. **Deploy both.** `npm run deploy` (yearend) and `npm run deploy:stats` (voiceowl-stats). Each prints its address.
8. **Lock the stats Worker to you (Cloudflare Access).** Dashboard > **Workers & Pages** > **voiceowl-stats** >
   **Settings** > **Domains & Routes** > its **workers.dev** entry: turn on Cloudflare Access, and allow only your
   own email. The first time, Cloudflare may ask you to choose a Zero Trust team name and the Free plan.
   Do this for **voiceowl-stats only**: Access on `yearend` would block every recipient.
   Opening the stats address then asks for a one-time code sent to your email.
9. **Optional extra check.** In Zero Trust, open the Access application made in step 8 and copy its **Audience
   (AUD) tag**. In `stats/wrangler.toml`, set `ACCESS_TEAM` (your team name, as in `<team>.cloudflareaccess.com`)
   and `ACCESS_AUD` under `[vars]`, then `npm run deploy:stats` again. The Worker then also checks Access's signed
   token itself, and refuses anything that did not come through Access.
10. **Let `campaign.mjs stats` through Access.** A script can't do the email login, so it uses an Access **service
    token**: Zero Trust > Access > Service credentials > Service Tokens > create one, and add a policy to the
    voiceowl-stats Access application that allows that service token (action **Service Auth**). Put its
    two values in `../../service/.env`:
    `CAMPAIGN_ACCESS_CLIENT_ID=...` and `CAMPAIGN_ACCESS_CLIENT_SECRET=...`.

The stats page in a browser: `https://voiceowl-stats.<subdomain>.workers.dev/stats?k=<campaign>&format=html&t=<STATS_TOKEN>`
(log in through Access first). `campaign.mjs stats` sends a named User-Agent, because workers.dev's Browser
Integrity Check turns away default script user agents.

## Use it in a campaign

In the send's `campaign.json`:

```json
"track": {
  "base": "https://yearend.<subdomain>.workers.dev",
  "statsBase": "https://voiceowl-stats.<subdomain>.workers.dev",
  "openPixel": true
}
```

The video button in the email is `href="{{Video Link}}"`; with tracking on, `campaign.mjs` fills it with that
person's landing page. Then, in `../../service`:

- `node campaign.mjs send <config>` gives every row a code first (the `Code` column), and skips rows marked Unsubscribed.
- `node campaign.mjs stats <config>` fetches the counts, prints who opened, clicked, watched and unsubscribed, writes
  `campaign_data/<campaign>/stats.csv` and fills the `Opened`, `Clicked`, `Watched` and `Unsubscribed` columns of the sheet.
- The stats page in a browser: `https://voiceowl-stats.<subdomain>.workers.dev/stats?k=<campaign>&format=html&t=<STATS_TOKEN>`.

## Run it on the laptop

Both Workers share one local database through `--persist-to`. Start them one after the other (starting both at the
same moment locks the database):

```bash
printf 'STATS_TOKEN=local-test-token\n' > stats/.dev.vars   # git-ignored
npm run db:local
npm run dev            # yearend, http://localhost:8787 (add --inspector-port 9230 if 9229 is taken)
npm run dev:stats      # voiceowl-stats, http://localhost:8788 (in a second terminal, --inspector-port 9231)
```

Set `"base": "http://localhost:8787", "statsBase": "http://localhost:8788"` in a test campaign to try the links and
`campaign.mjs stats`.
