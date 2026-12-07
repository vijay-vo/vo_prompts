// VoiceOwl campaign site (Cloudflare Worker): the year-end landing page with the video, and tracking for the
// campaign mails. Every route is keyed by an opaque recipient code; no email address is ever sent here or stored here.
// The campaign name comes in ?k=<campaign> (the folder name, e.g. sheet3_2026-12-05).
//
//   GET  /v/<code>?k=          the landing page (logs a visit)
//   GET  /c/<code>/<link>?k=   logs a click, then 302 to the link's page; only the links in LINKS, never a free URL
//   GET  /o/<code>.gif?k=      open pixel (1x1 GIF)
//   POST /e                    beacon from the landing page: {k, code, type: play|progress, detail}
//   GET  /u/<code>?k=          unsubscribe page with a button; POST (the button, or one-click from the mail app) unsubscribes
// There are no stats here: they are served by the private stats Worker (stats/), which reads the same D1 database.

import { CODE_RE, CAMPAIGN_RE, NO_STORE } from './shared.js';

const BOOK = 'https://calendar.app.google/QPAsAjq8fW6FPv9o6';
// The only places a tracked link can lead. "video" is our own landing page for the same code.
const LINKS = {
  book: () => BOOK,
  site: () => 'https://voiceowl.ai',
  linkedin: () => 'https://www.linkedin.com/company/voiceowlai',
  video: (origin, code, k) => `${origin}/v/${code}?k=${encodeURIComponent(k)}`,
};
const PROGRESS = new Set(['25', '50', '75', '100']);
const GIF = Uint8Array.from(atob('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'), c => c.charCodeAt(0));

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

const html = (title, body) => new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="font-family:Arial,sans-serif;max-width:480px;margin:60px auto;padding:0 16px;color:#1f2430"><h2 style="color:#0e1552">${title}</h2>${body}</body></html>`,
{ headers: { 'content-type': 'text/html; charset=utf-8', ...NO_STORE } });
