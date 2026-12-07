// VoiceOwl campaign site (Cloudflare Worker): the year-end landing page with the video, and tracking for the
// campaign mails. Every route is keyed by an opaque recipient code; no email address is ever sent here or stored here.
// The campaign name comes in ?k=<campaign> (the folder name, e.g. sheet3_2026-12-05).
//
//   GET  /v/<code>?k=          the landing page (logs a visit)
//   GET  /c/<code>/<link>?k=   logs a click, then 302 to the link's page; only the links in LINKS, never a free URL
//   GET  /o/<code>.gif?k=      open pixel (1x1 GIF)
//   POST /e                    beacon from the landing page: {k, code, type: play|progress, detail}
//   GET  /u/<code>?k=          unsubscribe page with a button; POST (the button, or one-click from the mail app) unsubscribes
//   GET  /stats?k=             counts per campaign and per code; needs STATS_TOKEN (Authorization: Bearer, or ?t=)
//                              JSON by default, an HTML table with ?format=html

const BOOK = 'https://calendar.app.google/QPAsAjq8fW6FPv9o6';
// The only places a tracked link can lead. "video" is our own landing page for the same code.
const LINKS = {
  book: () => BOOK,
  site: () => 'https://voiceowl.ai',
  linkedin: () => 'https://www.linkedin.com/company/voiceowlai',
  video: (origin, code, k) => `${origin}/v/${code}?k=${encodeURIComponent(k)}`,
};
const CODE_RE = /^[A-Za-z0-9_-]{8,32}$/;
const CAMPAIGN_RE = /^[a-z0-9_-]{1,64}$/;
const PROGRESS = new Set(['25', '50', '75', '100']);
const GIF = Uint8Array.from(atob('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'), c => c.charCodeAt(0));
const NO_STORE = { 'cache-control': 'no-store, max-age=0' };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const [route, code = '', link = ''] = url.pathname.split('/').slice(1);
    const k = url.searchParams.get('k') || '';
    const known = CODE_RE.test(code.replace(/\.gif$/, '')) && CAMPAIGN_RE.test(k);

    if (route === 'v' && request.method === 'GET') {
      if (known) await log(env, request, k, code, 'visit');
      const page = await env.ASSETS.fetch(new Request(new URL('/index.html', url)));
      return new Response(page.body, { headers: { 'content-type': 'text/html; charset=utf-8', ...NO_STORE } });
    }

    if (route === 'c' && request.method === 'GET') {
      const id = link.split(':')[0];
      if (!Object.hasOwn(LINKS, id)) return new Response('Not found', { status: 404 });
      if (known) await log(env, request, k, code, 'click', link === 'book:page' ? 'book:page' : id);
      // An unknown code still gets to the page, so a copied or mangled link never breaks for a person.
      const to = id === 'video' && !known ? `${url.origin}/` : LINKS[id](url.origin, code, k);
      return new Response(null, { status: 302, headers: { location: to, ...NO_STORE } });
    }

    if (route === 'o' && request.method === 'GET') {
      const c = code.replace(/\.gif$/, '');
      if (known) await log(env, request, k, c, 'open');
      return new Response(GIF, { headers: { 'content-type': 'image/gif', ...NO_STORE } });
    }

    if (route === 'e' && request.method === 'POST') {
      // sendBeacon posts text/plain, so the body is read as text and parsed here. Small bodies only.
      const raw = (await request.text()).slice(0, 500);
      let e; try { e = JSON.parse(raw); } catch { return new Response(null, { status: 204 }); }
      const ok = CODE_RE.test(String(e.code)) && CAMPAIGN_RE.test(String(e.k));
      if (ok && e.type === 'play') await log(env, request, e.k, e.code, 'play');
      if (ok && e.type === 'progress' && PROGRESS.has(String(e.detail))) await log(env, request, e.k, e.code, 'progress', String(e.detail));
      return new Response(null, { status: 204 });
    }

    if (route === 'u') {
      if (request.method === 'POST') {
        if (known) await log(env, request, k, code, 'unsubscribe', null, false);
        return html('You are unsubscribed', '<p>You won\'t get these emails from us again.</p>');
      }
      if (request.method === 'GET') {
        // A GET only shows the button: mail scanners open links, and must not unsubscribe anyone.
        return html('Unsubscribe', `<p>Stop getting these emails from VoiceOwl?</p><form method="post"><button type="submit"
          style="background:#fd406a;color:#fff;border:0;border-radius:6px;padding:11px 20px;font-size:15px;font-weight:bold;cursor:pointer">Unsubscribe</button></form>`);
      }
    }

    if (route === 'stats' && request.method === 'GET') {
      if (!(await authorized(request, url, env))) return new Response('Unauthorized', { status: 401, headers: { 'www-authenticate': 'Bearer' } });
      const data = await stats(env, CAMPAIGN_RE.test(k) ? k : '');
      if (url.searchParams.get('format') === 'html') return statsHtml(data);
      return Response.json(data, { headers: NO_STORE });
    }

    // Anything else: the files in public/ (the page at /, the logo, the video), or 404.
    return env.ASSETS.fetch(request);
  },
};

// ---------- logging ----------
async function log(env, request, campaign, code, type, detail = null, checkBot = true) {
  const ua = request.headers.get('user-agent') || '';
  const cls = uaClass(ua);
  const bot = checkBot && (cls === 'bot' || isPrefetch(request)) ? 1 : 0;
  await env.DB.prepare('INSERT INTO events (campaign, code, type, detail, ts, country, ua_class, bot) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(campaign, code, type, detail, new Date().toISOString(), request.cf?.country || null, cls, bot).run();
}

// Mail security scanners, link previews and scripts. Gmail's image proxy is NOT a bot: it is how Gmail shows an open.
const BOT_RE = /bot|crawl|spider|slurp|preview|scanner|safelinks|proofpoint|mimecast|barracuda|forcepoint|symantec|trendmicro|headless|phantom|python|curl|wget|go-http|java\/|okhttp|axios|node-fetch|httpclient|facebookexternalhit|linkedinbot|slackbot|whatsapp|skypeuripreview|bingpreview/i;
export function uaClass(ua) {
  if (!ua) return 'bot';
  if (/GoogleImageProxy/i.test(ua)) return 'gmail-proxy';
  if (BOT_RE.test(ua)) return 'bot';
  if (/iPhone|iPad|Android|Mobile/i.test(ua)) return 'mobile';
  if (/Windows|Macintosh|Linux|CrOS/i.test(ua)) return 'desktop';
  return 'other';
}
const isPrefetch = (r) => r.method === 'HEAD' || /prefetch|prerender/i.test(`${r.headers.get('sec-purpose') || ''} ${r.headers.get('purpose') || ''} ${r.headers.get('x-moz') || ''}`);

// ---------- stats ----------
async function authorized(request, url, env) {
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '') || url.searchParams.get('t') || '';
  if (!env.STATS_TOKEN || !given) return false;
  // Compare hashes, so both sides are the same length and the compare takes the same time whatever the input.
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([given, env.STATS_TOKEN].map(s => crypto.subtle.digest('SHA-256', enc.encode(s))));
  return crypto.subtle.timingSafeEqual(a, b);
}

async function stats(env, campaign) {
  const where = campaign ? 'WHERE campaign = ?' : '';
  const q = (sql) => env.DB.prepare(sql).bind(...(campaign ? [campaign] : [])).all().then(r => r.results);
  const perCode = await q(`SELECT campaign, code,
      SUM(type = 'open' AND bot = 0) AS opens,
      SUM(type = 'visit' AND bot = 0) AS visits,
      SUM(type = 'click' AND bot = 0) AS clicks,
      SUM(type = 'click' AND bot = 0 AND detail = 'video') AS video_clicks,
      SUM(type = 'click' AND bot = 0 AND detail LIKE 'book%') AS book_clicks,
      SUM(type = 'play' AND bot = 0) AS plays,
      MAX(CASE WHEN type = 'progress' AND bot = 0 THEN CAST(detail AS INTEGER) ELSE 0 END) AS watched_pct,
      MAX(type = 'unsubscribe') AS unsubscribed,
      SUM(bot) AS bot_hits,
      MIN(CASE WHEN bot = 0 THEN ts END) AS first_seen,
      MAX(CASE WHEN bot = 0 THEN ts END) AS last_seen,
      MAX(CASE WHEN bot = 0 THEN country END) AS country
    FROM events ${where} GROUP BY campaign, code ORDER BY campaign, last_seen DESC`);
  const campaigns = {};
  for (const r of perCode) {
    const c = campaigns[r.campaign] ||= { campaign: r.campaign, people: 0, opened: 0, visited: 0, clicked: 0, clicked_video: 0, clicked_book: 0, played: 0, watched_half: 0, watched_all: 0, unsubscribed: 0, bot_hits: 0 };
    c.people++;
    if (r.opens) c.opened++;
    if (r.visits) c.visited++;
    if (r.clicks) c.clicked++;
    if (r.video_clicks) c.clicked_video++;
    if (r.book_clicks) c.clicked_book++;
    if (r.plays) c.played++;
    if (r.watched_pct >= 50) c.watched_half++;
    if (r.watched_pct >= 100) c.watched_all++;
    if (r.unsubscribed) c.unsubscribed++;
    c.bot_hits += r.bot_hits;
  }
  return { generated: new Date().toISOString(), campaigns: Object.values(campaigns), codes: perCode };
}

function statsHtml({ generated, campaigns, codes }) {
  const table = (rows) => {
    if (!rows.length) return '<p>No events yet.</p>';
    const cols = Object.keys(rows[0]);
    return `<table><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${rows.map(r => `<tr>${cols.map(c => `<td>${esc(r[c] ?? '')}</td>`).join('')}</tr>`).join('')}</table>`;
  };
  return new Response(`<!doctype html><html><head><meta charset="utf-8"><title>Campaign stats</title><style>
    body{font-family:Arial,sans-serif;color:#1f2430;margin:24px} h1,h2{color:#0e1552} table{border-collapse:collapse;font-size:13px;margin-bottom:24px}
    th,td{border:1px solid #e6e8ec;padding:5px 8px;text-align:left} th{background:#f3f6fd}</style></head><body>
    <h1>Campaign stats</h1><p>${esc(generated)}. People are codes; the laptop's sheet joins them to names. Bot hits are not counted.</p>
    <h2>Per campaign</h2>${table(campaigns)}<h2>Per recipient code</h2>${table(codes)}</body></html>`,
  { headers: { 'content-type': 'text/html; charset=utf-8', ...NO_STORE } });
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const html = (title, body) => new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="font-family:Arial,sans-serif;max-width:480px;margin:60px auto;padding:0 16px;color:#1f2430"><h2 style="color:#0e1552">${title}</h2>${body}</body></html>`,
{ headers: { 'content-type': 'text/html; charset=utf-8', ...NO_STORE } });
