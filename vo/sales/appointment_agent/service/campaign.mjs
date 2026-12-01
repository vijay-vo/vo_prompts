// Email campaigns: one HTML template sent to a CSV list through the Gmail API at a steady pace, with open, click,
// unsubscribe and booking tracking. Campaign mails are built here, not by mimeMessage, and carry no X-VoiceOwl-Agent
// header: replies go to the inbox for a person, Ruchika AI's reply gate never picks them up.
//
// Run in the service folder (the config is a campaign JSON such as ../campaign/black_friday_2026.json):
//   node campaign.mjs preview <config> --list leads.csv              fill the first row into preview.html, send nothing
//   node campaign.mjs test    <config> --to you@x.com [--first Vijay] one mail to you, tracked as a test
//   node campaign.mjs send    <config> --list leads.csv [--max 400] [--delay 30] [--yes]
//   node campaign.mjs stats   <config> [--csv report.csv]
//   node campaign.mjs unsubscribe <email>
// The list needs an email column and a first name column; nothing else is used.
// Data (who was sent what, opens, clicks, unsubscribes) is kept in campaign_data/, which is git-ignored: it holds addresses.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const NAME_RE = /^[a-z0-9_-]{1,64}$/;
const TOKEN_RE = /^[A-Za-z0-9_-]{16}$/;
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
const SCANNER_SECONDS = 120; // a click this soon after sending is most likely a company mail scanner, not a person

// ---------- files ----------
export const dataDir = (env) => env.CAMPAIGN_DATA_DIR || path.join(HERE, 'campaign_data');
const campDir = (env, name) => path.join(dataDir(env), name);
const readJsonl = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch { return []; } };
const appendJsonl = (f, obj) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.appendFileSync(f, JSON.stringify(obj) + '\n'); };
const unsubFile = (env) => path.join(dataDir(env), 'unsubscribed.txt');
export const unsubscribed = (env) => { try { return new Set(fs.readFileSync(unsubFile(env), 'utf8').split('\n').map(s => s.trim().toLowerCase()).filter(Boolean)); } catch { return new Set(); } };
export function addUnsubscribe(env, email) {
  email = String(email).trim().toLowerCase();
  if (!EMAIL_RE.test(email) || unsubscribed(env).has(email)) return false;
  fs.mkdirSync(dataDir(env), { recursive: true }); fs.appendFileSync(unsubFile(env), email + '\n'); return true;
}

export function loadConfig(file) {
  const cfg = JSON.parse(fs.readFileSync(file, 'utf8')), dir = path.dirname(path.resolve(file));
  if (!NAME_RE.test(cfg.name || '')) throw new Error('config "name" must be lowercase letters, digits, _ or -');
  return { ...cfg, html: fs.readFileSync(path.resolve(dir, cfg.html), 'utf8'), text: fs.readFileSync(path.resolve(dir, cfg.text), 'utf8'),
    images: Object.entries(cfg.inlineImages || {}).map(([cid, f]) => ({ cid, file: path.basename(f), data: fs.readFileSync(path.resolve(dir, f)) })) };
}

// ---------- list ----------
export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head = [], ...body] = rows.filter(r => r.some(c => c.trim()));
  const key = (names) => head.findIndex(h => names.includes(h.trim().toLowerCase().replace(/[\s_-]+/g, '')));
  const e = key(['email', 'emailaddress', 'workemail', 'recipientemail']), f = key(['firstname', 'fname', 'first']);
  if (e < 0) throw new Error('the list needs an email column (email, Email Address, ...)');
  if (f < 0) throw new Error('the list needs a first name column (First Name, fname, ...)');
  return body.map(r => ({ email: (r[e] || '').trim().toLowerCase(), firstName: niceName(r[f]) }));
}
// "JANE" and "jane" become "Jane"; "McDonald" and "Mary-Ann" stay as they are.
export function niceName(s) {
  s = String(s ?? '').trim().replace(/\s+/g, ' ');
  if (/^(not available|null|none|n\/a|-)$/i.test(s)) return '';
  if (s === s.toUpperCase() || s === s.toLowerCase()) s = s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  return s;
}

// ---------- one mail ----------
export const tokenFor = (env, name, email) => crypto.createHmac('sha256', String(env.CAMPAIGN_SECRET || env.API_KEY)).update(`${name}:${email}`).digest('base64url').slice(0, 16);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Template comments are notes for us, not for the prospect; Outlook conditional comments stay.
const stripNotes = (html) => html.replace(/<!--(?!\[if|<!\[endif|>)[\s\S]*?-->\s*/g, '');
const fill = (t, vals, enc = (s) => s) => t.replace(/\{\{([^}]+)\}\}/g, (m, k) => {
  const v = vals[k.trim()];
  if (v === undefined || v === '') throw new Error(`no value for {{${k.trim()}}}: set it in the config "values"`);
  return enc(v);
});
export function linksOf(html) { return [...new Set([...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map(m => m[1]))]; }

export function render(cfg, { email, firstName }, { base, token }) {
  const unsubscribeUrl = `${base}/u/${cfg.name}/${token}`;
  // The first name works as {{First Name}} or {{fname}}.
  const vals = { ...(cfg.values || {}), unsubscribeUrl, 'First Name': firstName, fname: firstName };
  let { html, text, subject } = cfg;
  html = stripNotes(html);
  if (!firstName) { // no name: "Hi there," and the subject without the name
    const hi = /Hi \{\{\s*(First Name|fname)\s*\}\},/g;
    html = html.replace(hi, 'Hi there,'); text = text.replace(hi, 'Hi there,');
    subject = subject.replace(/^\{\{\s*(First Name|fname)\s*\}\},?\s*/, ''); subject = subject.charAt(0).toUpperCase() + subject.slice(1);
  }
  html = fill(html, vals, esc); text = fill(text, vals); subject = fill(subject, vals);
  // Every link goes through /t/c so a click is counted, then the prospect lands on the real page.
  const links = linksOf(html).filter(u => u !== unsubscribeUrl);
  links.forEach((u, i) => {
    const tracked = `${base}/t/c/${cfg.name}/${token}/${i}`;
    html = html.split(`href="${u}"`).join(`href="${tracked}"`);
    text = text.split(u).join(tracked);
  });
  html = html.replace('</body>', `<img src="${base}/t/o/${cfg.name}/${token}.gif" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0">\n</body>`);
  return { to: email, subject, html, text, links, unsubscribeUrl };
}

const b64lines = (buf) => Buffer.from(buf).toString('base64').replace(/.{76}/g, '$&\r\n');
const oneLine = (v) => String(v ?? '').replace(/[\r\n]+/g, ' ').trim();
// multipart/related: the text and HTML versions, plus the inline images the HTML shows by cid.
export function campaignMime({ to, subject, text, html, unsubscribeUrl }, images = []) {
  const id = crypto.randomBytes(9).toString('hex'), rel = `rel_${id}`, alt = `alt_${id}`;
  const crlf = (s) => s.replace(/\r?\n/g, '\r\n');
  return [
    `To: ${oneLine(to)}`, `Subject: =?UTF-8?B?${Buffer.from(oneLine(subject)).toString('base64')}?=`,
    `List-Unsubscribe: <${unsubscribeUrl}>`, 'List-Unsubscribe-Post: List-Unsubscribe=One-Click',
    'MIME-Version: 1.0', `Content-Type: multipart/related; boundary="${rel}"`, '',
    `--${rel}`, `Content-Type: multipart/alternative; boundary="${alt}"`, '',
    `--${alt}`, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64lines(crlf(text)),
    `--${alt}`, 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64lines(crlf(html)),
    `--${alt}--`,
    ...images.flatMap(im => [`--${rel}`, `Content-Type: image/png; name="${im.file}"`, 'Content-Transfer-Encoding: base64',
      `Content-ID: <${im.cid}>`, `Content-Disposition: inline; filename="${im.file}"`, '', b64lines(im.data)]),
    `--${rel}--`, '',
  ].join('\r\n');
}

// ---------- tracking routes (no API key: the prospect's mail app and browser call these) ----------
const page = (title, body) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>` +
  `<body style="font-family:Arial,sans-serif;max-width:480px;margin:60px auto;padding:0 16px;color:#1f2430"><h2 style="color:#0e1552">${title}</h2>${body}</body></html>`;
export async function handleTracking(req, res, env) {
  // /t/o/<campaign>/<token>.gif   open (a 1x1 image)
  // /t/c/<campaign>/<token>/<n>   click on link n of links.json, then on to the real page
  // /u/<campaign>/<token>         unsubscribe: GET shows a button, POST (the button, or one-click from the mail app) unsubscribes
  const u = new URL(req.url, 'http://x'), seg = u.pathname.split('/').slice(1);
  const [kind, sub] = seg[0] === 't' ? ['t', seg[1]] : [seg[0], null];
  const [name, rawToken, linkNo] = kind === 't' ? seg.slice(2) : seg.slice(1);
  const token = String(rawToken || '').replace(/\.gif$/, '');
  const ok = NAME_RE.test(name || '') && TOKEN_RE.test(token);
  const log = (type, extra = {}) => ok && appendJsonl(path.join(campDir(env, name), 'events.jsonl'),
    { at: new Date().toISOString(), type, token, ...extra, ua: String(req.headers['user-agent'] || '').slice(0, 200) });
  const html = (title, body) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(page(title, body)); };

  if (kind === 't' && sub === 'o') {
    log('open');
    res.writeHead(200, { 'content-type': 'image/gif', 'cache-control': 'no-store, max-age=0' }); return res.end(GIF);
  }
  if (kind === 't' && sub === 'c') {
    let to = 'https://voiceowl.ai';
    if (ok && /^\d{1,3}$/.test(linkNo || '')) {
      try { const links = JSON.parse(fs.readFileSync(path.join(campDir(env, name), 'links.json'), 'utf8')); if (links[linkNo]) to = links[linkNo]; } catch {}
      log('click', { link: Number(linkNo), url: to });
    }
    res.writeHead(302, { location: to, 'cache-control': 'no-store' }); return res.end();
  }
  if (kind === 'u' && ok) {
    if (req.method !== 'POST') return html('Unsubscribe', '<p>Stop getting these emails from VoiceOwl?</p><form method="post"><button type="submit" style="background:#fd406a;color:#fff;border:0;border-radius:6px;padding:11px 20px;font-size:15px;font-weight:bold;cursor:pointer">Unsubscribe</button></form>');
    const sent = readJsonl(path.join(campDir(env, name), 'sent.jsonl')).find(s => s.token === token);
    if (sent) { addUnsubscribe(env, sent.email); log('unsubscribe'); }
    return html('You are unsubscribed', '<p>You will not get these emails from VoiceOwl again.</p>');
  }
  res.writeHead(404, { 'content-type': 'text/plain' }); res.end('not found');
}

// ---------- commands ----------
function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) { const k = argv[i].slice(2); o[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; }
    else o._.push(argv[i]);
  }
  return o;
}
const baseUrl = (env, need) => {
  const b = String(env.PUBLIC_URL || '').replace(/\/+$/, '');
  if (need && !/^(https:\/\/|http:\/\/(127\.0\.0\.1|localhost)[:/])/.test(b + '/')) throw new Error('set PUBLIC_URL in .env to the service\'s https address (the fixed ngrok domain or the cloud host): every link in the mail goes through it');
  return b || 'https://PUBLIC_URL.invalid';
};
function saveLinks(env, cfg, links) {
  const f = path.join(campDir(env, cfg.name), 'links.json');
  let old = null; try { old = JSON.parse(fs.readFileSync(f, 'utf8')); } catch {}
  if (old && JSON.stringify(old) !== JSON.stringify(links)) throw new Error(`the links in the template changed after mails went out (${f}); use a new campaign name`);
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(links, null, 2));
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

export async function sendOne({ env, google, cfg, row, test = false }) {
  const token = tokenFor(env, cfg.name, row.email);
  const m = render(cfg, row, { base: baseUrl(env, true), token });
  saveLinks(env, cfg, m.links);
  const { messageId, threadId } = await google.sendRaw(campaignMime(m, cfg.images));
  appendJsonl(path.join(campDir(env, cfg.name), 'sent.jsonl'), { at: new Date().toISOString(), email: row.email, firstName: row.firstName, token, messageId, threadId, test });
  return { messageId, subject: m.subject };
}

export async function stats({ env, google, cfg }) {
  const sent = readJsonl(path.join(campDir(env, cfg.name), 'sent.jsonl')).filter(s => !s.test);
  const ev = readJsonl(path.join(campDir(env, cfg.name), 'events.jsonl'));
  const unsub = unsubscribed(env);
  const byToken = new Map(sent.map(s => [s.token, { ...s, opens: 0, clicks: 0, scannerClicks: 0, links: new Set(), booked: '' }]));
  for (const e of ev) {
    const p = byToken.get(e.token); if (!p) continue;
    if (e.type === 'open') { p.opens++; p.firstOpen ||= e.at; }
    if (e.type === 'click') {
      if ((Date.parse(e.at) - Date.parse(p.at)) / 1000 < SCANNER_SECONDS) p.scannerClicks++;
      else { p.clicks++; p.links.add(e.url); p.firstClick ||= e.at; }
    }
  }
  let bookingNote = '';
  if (sent.length) {
    try {
      const since = new Date(Math.min(...sent.map(s => Date.parse(s.at)))).toISOString();
      const byEmail = new Map([...byToken.values()].map(p => [p.email, p]));
      for (const evn of await google.listEvents(since)) {
        if (evn.status === 'cancelled') continue;
        for (const a of evn.attendees || []) {
          const p = byEmail.get(String(a.email || '').toLowerCase());
          if (p && Date.parse(evn.created || 0) >= Date.parse(p.at)) p.booked = evn.start?.dateTime || evn.start?.date || 'yes';
        }
      }
    } catch (e) { bookingNote = `bookings not checked: ${e.message}`; }
  }
  const people = [...byToken.values()].map(p => ({ ...p, unsubscribed: unsub.has(p.email) }));
  const n = (f) => people.filter(f).length;
  const linkCounts = {};
  for (const p of people) for (const l of p.links) linkCounts[l] = (linkCounts[l] || 0) + 1;
  return { campaign: cfg.name, sent: people.length, opened: n(p => p.opens), clicked: n(p => p.clicks), booked: n(p => p.booked),
    unsubscribed: n(p => p.unsubscribed), scannerClicksOnly: n(p => !p.clicks && p.scannerClicks), linkCounts, bookingNote, people };
}

async function main() {
  const { loadEnv } = await import('./server.mjs');
  const { makeGoogle } = await import('./google.mjs');
  const env = loadEnv(), a = args(process.argv.slice(2)), [cmd, cfgFile] = a._;
  if (cmd === 'unsubscribe') { console.log(addUnsubscribe(env, cfgFile) ? `unsubscribed ${cfgFile}` : 'not added (already there or not an address)'); return; }
  if (!['preview', 'test', 'send', 'stats'].includes(cmd) || !cfgFile) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(4, 11).join('\n')); process.exit(1); }
  const cfg = loadConfig(cfgFile), google = makeGoogle(env);

  if (cmd === 'preview') {
    const rows = a.list ? parseCsv(fs.readFileSync(a.list, 'utf8')) : [{ email: 'preview@example.com', firstName: a.first || 'Vijay' }];
    const m = render(cfg, rows[0], { base: baseUrl(env, false), token: tokenFor(env, cfg.name, rows[0].email) });
    let html = m.html; for (const im of cfg.images) html = html.split(`cid:${im.cid}`).join(`data:image/png;base64,${im.data.toString('base64')}`);
    const out = path.join(campDir(env, cfg.name), 'preview.html');
    fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html); fs.writeFileSync(out.replace(/html$/, 'txt'), m.text);
    console.log(`Subject: ${m.subject}\nTo: ${m.to}\nLinks (tracked): ${m.links.join(', ')}\nPreview: ${out} (open it in a browser) and preview.txt`);
    return;
  }
  if (cmd === 'test') {
    if (!EMAIL_RE.test(a.to || '')) throw new Error('--to you@example.com');
    const r = await sendOne({ env, google, cfg, row: { email: a.to.toLowerCase(), firstName: niceName(a.first || '') }, test: true });
    console.log(`sent to ${a.to}: "${r.subject}" (${r.messageId}). Open it, click the buttons, then: node campaign.mjs stats ${cfgFile} --tests`);
    return;
  }
  if (cmd === 'stats') {
    const s = await stats({ env, google, cfg });
    console.log(`${s.campaign}: sent ${s.sent}, opened ${s.opened}, clicked ${s.clicked}, booked ${s.booked}, unsubscribed ${s.unsubscribed}` +
      (s.scannerClicksOnly ? ` (${s.scannerClicksOnly} more clicked only within ${SCANNER_SECONDS}s of sending: mail scanners, not counted)` : ''));
    for (const [l, c] of Object.entries(s.linkCounts)) console.log(`  ${c} clicked ${l}`);
    if (s.bookingNote) console.log(`  ${s.bookingNote}`);
    console.log('Opens are approximate: Apple Mail loads every image (more opens), and blocked images hide real ones.');
    if (a.csv) {
      const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      fs.writeFileSync(a.csv, ['email,firstName,sentAt,opens,firstOpen,clicks,linksClicked,booked,unsubscribed',
        ...s.people.map(p => [p.email, p.firstName, p.at, p.opens, p.firstOpen, p.clicks, [...p.links].join(' '), p.booked, p.unsubscribed].map(q).join(','))].join('\n'));
      console.log(`per person: ${a.csv} (holds addresses: keep it out of git)`);
    }
    return;
  }
  // send
  const rows = parseCsv(fs.readFileSync(a.list, 'utf8'));
  const done = new Set(readJsonl(path.join(campDir(env, cfg.name), 'sent.jsonl')).filter(s => !s.test).map(s => s.email));
  const unsub = unsubscribed(env), seen = new Set(), skip = { bad: 0, dup: 0, sent: 0, unsub: 0 }, todo = [];
  for (const r of rows) {
    if (!EMAIL_RE.test(r.email)) skip.bad++; else if (seen.has(r.email)) skip.dup++;
    else if (done.has(r.email)) skip.sent++; else if (unsub.has(r.email)) skip.unsub++; else todo.push(r);
    seen.add(r.email);
  }
  for (const r of todo) render(cfg, r, { base: baseUrl(env, true), token: 'x'.repeat(16) }); // every mail fills before the first one goes
  const max = Number(a.max || 400), delay = Number(a.delay || 30), batch = todo.slice(0, max);
  console.log(`${rows.length} rows: ${batch.length} to send now (of ${todo.length} left); skipped ${skip.sent} already sent, ${skip.unsub} unsubscribed, ${skip.dup} repeated, ${skip.bad} without a valid email.`);
  console.log(`One mail about every ${delay}s: about ${Math.ceil(batch.length * delay / 60)} minutes. Ctrl+C stops; running it again carries on.`);
  if (!a.yes) { console.log('Nothing sent. Add --yes to send.'); return; }
  let i = 0;
  for (const row of batch) {
    try { await sendOne({ env, google, cfg, row }); console.log(`${++i}/${batch.length} sent`); }
    catch (e) { console.error(`stopped after ${i}: ${e.message}`); process.exitCode = 1; return; }
    if (i < batch.length) await sleep(delay * 1000 * (0.7 + Math.random() * 0.6));
  }
  console.log(`done: ${i} sent.`);
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e.message); process.exit(1); });
