// Campaign sending and the booked check against the mock Google: node campaign.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { makeGoogle } from './google.mjs';
import { loadConfig, parseCsv, markSheet, niceName, render, campaignMime, sendOne, booked, ensureCodes, joinStats, fetchStats } from './campaign.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'camp-'));
const env = { GOOGLE_MOCK: '1', CAMPAIGN_DATA_DIR: dir };
const google = makeGoogle(env);
const cfg = loadConfig('../campaign/bharat_leads/sheet1_2026-12-01/campaign.json');
assert.ok(cfg.list.endsWith('bharat_leads/sheet1_2026-12-01/Database Companies Sales Mail - Sheet1.csv'), 'the list comes from the config');

// list: only email and first name, names tidied
const rows = parseCsv('First Name,Last Name,Email,Title\n"JANE",Doe,Jane@Acme.com,VP\nmary-ann,X,mary@x.com,CEO\n,Y,noname@x.com,\n');
assert.deepEqual(rows.map(({ email, firstName }) => ({ email, firstName })), [{ email: 'jane@acme.com', firstName: 'Jane' }, { email: 'mary@x.com', firstName: 'Mary-Ann' }, { email: 'noname@x.com', firstName: '' }]);
assert.equal(niceName('McDonald'), 'McDonald');
assert.deepEqual(parseCsv('First Name,Email,Sent Status,Booked Status\r\nAnn,ann@x.io,,\r\nBo,bo@x.io,Yes,\r\n'),
  [{ email: 'ann@x.io', firstName: 'Ann', sent: false, cols: { 'First Name': 'Ann', Email: 'ann@x.io', 'Sent Status': '', 'Booked Status': '' } },
   { email: 'bo@x.io', firstName: 'Bo', sent: true, cols: { 'First Name': 'Bo', Email: 'bo@x.io', 'Sent Status': 'Yes', 'Booked Status': '' } }], 'the leads sheet; Sent Status Yes is skipped');
// any sheet column fills the template by its header; a blank one stops the send
const [acme, blank] = parseCsv('First Name,Email,Company\nAnn,ann@x.io,Acme\nBo,bo@x.io,\n');
assert.equal(render({ subject: 'Hi', html: '<p>{{Company}}</p>', text: 'Hi {{First Name}}, {{Company}}' }, acme).text, 'Hi Ann, Acme');
assert.throws(() => render({ subject: 'Hi', html: '{{Company}}', text: '' }, blank), /no value for \{\{Company\}\}/);

// the sheet: Sent Status and Booked Status written by email, other columns and line endings kept, columns added if missing
const sheet = path.join(os.tmpdir(), `sheet-${process.pid}.csv`);
fs.writeFileSync(sheet, 'First Name,Email,Note\r\nAnn,Ann@x.io,"a, b"\r\nBo,bo@x.io,\r\n');
markSheet(sheet, new Map([['ann@x.io', { 'Sent Status': 'Yes' }]]));
markSheet(sheet, new Map([['ann@x.io', { 'Booked Status': 'Yes' }], ['bo@x.io', { 'Booked Status': '' }]]));
assert.equal(fs.readFileSync(sheet, 'utf8'), 'First Name,Email,Note,Sent Status,Booked Status\r\nAnn,Ann@x.io,"a, b",Yes,Yes\r\nBo,bo@x.io,,,\r\n');
fs.rmSync(sheet);
assert.throws(() => render({ ...cfg, values: { x: '' }, subject: 'Hi {{x}}' }, rows[0]), /\{\{x\}\}/, 'an empty value stops the send');

// render: name filled, our notes stripped, links straight to their pages
const m = render(cfg, rows[0]);
assert.equal(m.subject, "Jane, we're giving away 500,000 free AI calling minutes");
assert.ok(m.html.includes('Hi Jane,') && m.text.includes('Hi Jane,'));
assert.ok(!m.html.includes('Placeholders') && m.html.includes('<!--[if !mso]><!-->'), 'our notes removed, Outlook comment kept');
assert.ok(m.html.includes('href="https://calendar.app.google/QPAsAjq8fW6FPv9o6"') && m.text.includes('https://calendar.app.google/QPAsAjq8fW6FPv9o6'), 'booking link goes straight to the calendar');
assert.ok(!/\{\{/.test(m.html + m.text + m.subject));
const nn = render(cfg, rows[2]);
assert.equal(nn.subject, "We're giving away 500,000 free AI calling minutes"); assert.ok(nn.html.includes('Hi there,'));

// MIME: no agent header, mailto unsubscribe, text + html + inline logo
const mime = campaignMime(m, cfg.images, 'ruchika@voiceowl.ai');
assert.ok(!/X-VoiceOwl-Agent/i.test(mime), 'campaign mails never carry the Ruchika AI header');
assert.match(mime, /\r\nList-Unsubscribe: <mailto:ruchika@voiceowl\.ai\?subject=unsubscribe>\r\n/);
assert.match(mime, /multipart\/related[\s\S]*text\/plain[\s\S]*text\/html[\s\S]*Content-ID: <voiceowl-logo>/);

// send two, one test; Jane books after her mail, Mary had a meeting made before hers
await sendOne({ env, google, cfg, row: rows[0], sender: 'r@voiceowl.ai' });
await sendOne({ env, google, cfg, row: rows[1], sender: 'r@voiceowl.ai' });
await sendOne({ env, google, cfg, row: { email: 'me@voiceowl.ai', firstName: 'Me' }, sender: 'r@voiceowl.ai', test: true });
assert.equal(google.raw.length, 3);
const later = new Date(Date.now() + 60000).toISOString(), earlier = '2026-01-01T00:00:00Z';
google.calEvents.push(
  { status: 'confirmed', created: later, start: { dateTime: '2026-12-03T10:00:00+05:30' }, attendees: [{ email: 'ruchika@voiceowl.ai' }, { email: 'Jane@acme.com' }] },
  { status: 'confirmed', created: earlier, start: { dateTime: '2026-12-04T10:00:00+05:30' }, attendees: [{ email: 'mary@x.com' }] },
  { status: 'confirmed', created: later, start: { dateTime: '2026-12-04T11:00:00+05:30' }, attendees: [{ email: 'me@voiceowl.ai' }] },
);
const r = await booked({ env, google, cfg });
assert.equal(r.sent, 2, 'test mails are not counted');
assert.deepEqual(r.people.filter(p => p.booked).map(p => p.email), ['jane@acme.com'], 'only bookings made after the mail, by people on the list');

// ---------- tracked campaigns ("track" in campaign.json) ----------
// the base must be an https site address (or localhost for tests)
const tdir = fs.mkdtempSync(path.join(os.tmpdir(), 'track-'));
fs.writeFileSync(path.join(tdir, 'e.html'), '<html><body>x</body></html>'); fs.writeFileSync(path.join(tdir, 'e.txt'), 'x');
const tcfg = (track) => { fs.writeFileSync(path.join(tdir, 'c.json'), JSON.stringify({ name: 't1', subject: 's', html: 'e.html', text: 'e.txt', track })); return loadConfig(path.join(tdir, 'c.json')); };
assert.equal(tcfg({ base: 'https://go.voiceowl.ai/' }).track.base, 'https://go.voiceowl.ai', 'trailing slash dropped');
assert.throws(() => tcfg({ base: 'http://go.voiceowl.ai' }), /https/);
assert.throws(() => tcfg({ base: 'https://go.voiceowl.ai/x' }), /no path/);
assert.equal(tcfg({ base: 'https://yearend.x.workers.dev' }).track.statsBase, 'https://yearend.x.workers.dev', 'statsBase defaults to base');
assert.equal(tcfg({ base: 'https://yearend.x.workers.dev', statsBase: 'https://voiceowl-stats.x.workers.dev/' }).track.statsBase, 'https://voiceowl-stats.x.workers.dev');
assert.throws(() => tcfg({ base: 'https://yearend.x.workers.dev', statsBase: 'http://evil.example' }), /statsBase/);
fs.rmSync(tdir, { recursive: true });

const tracked = { ...cfg, track: { base: 'https://go.example.com', openPixel: true }, html: cfg.html.replace('</table>\n</td></tr></table>', '<a href="{{Video Link}}">Watch</a></table>\n</td></tr></table>') };
assert.throws(() => render(tracked, rows[0]), /no tracking code/, 'a tracked mail needs its code');
const tm = render(tracked, { ...rows[0], code: 'Code12345678' });
const go = (id) => `https://go.example.com/c/Code12345678/${id}?k=sheet1_2026-12-01`;
assert.ok(tm.html.includes(`href="${go('book')}"`) && tm.html.includes(`href="${go('site')}"`) && tm.html.includes(`href="${go('linkedin')}"`), 'links go through the site');
assert.ok(tm.html.includes(`href="${go('video')}"`), '{{Video Link}} is the tracked landing page');
assert.ok(!tm.html.includes('href="https://calendar.app.google') && !tm.text.includes('https://calendar.app.google'), 'no straight booking link left');
assert.ok(tm.text.includes(go('book')) && tm.text.includes(go('linkedin')), 'the text version is tracked too');
assert.ok(tm.html.includes('<img src="https://go.example.com/o/Code12345678.gif?k=sheet1_2026-12-01"'), 'open pixel');
assert.ok(!render({ ...tracked, track: { ...tracked.track, openPixel: false } }, { ...rows[0], code: 'Code12345678' }).html.includes('/o/'), 'pixel can be turned off');
assert.equal(tm.unsubscribeUrl, 'https://go.example.com/u/Code12345678?k=sheet1_2026-12-01');
assert.ok(!tm.html.includes('jane@acme.com') && !tm.text.includes('jane@acme.com'), 'no address in any link');
const tmime = campaignMime(tm, [], 'ruchika@voiceowl.ai');
assert.match(tmime, /\r\nList-Unsubscribe: <https:\/\/go\.example\.com\/u\/Code12345678\?k=sheet1_2026-12-01>, <mailto:ruchika@voiceowl\.ai\?subject=unsubscribe>\r\nList-Unsubscribe-Post: List-Unsubscribe=One-Click\r\n/);
assert.ok(!/List-Unsubscribe-Post/.test(mime), 'untracked mails keep only the mailto');

// codes: made once per address, kept in the sheet, the same on the next run; a repeated address shares one
const csheet = path.join(os.tmpdir(), `codes-${process.pid}.csv`);
fs.writeFileSync(csheet, 'First Name,Email\nAnn,ann@x.io\nBo,bo@x.io\nAnn2,ann@x.io\n,\n');
const c1 = ensureCodes(csheet, parseCsv(fs.readFileSync(csheet, 'utf8')));
assert.ok(c1.slice(0, 3).every(r => /^[A-Za-z0-9_-]{12}$/.test(r.code)) && c1[0].code !== c1[1].code && c1[2].code === c1[0].code);
const c2 = ensureCodes(csheet, parseCsv(fs.readFileSync(csheet, 'utf8')));
assert.deepEqual(c2.map(r => r.code), c1.map(r => r.code), 'codes kept across runs');
assert.match(fs.readFileSync(csheet, 'utf8'), /^First Name,Email,Code\n/);
fs.writeFileSync(csheet, 'First Name,Email,Unsubscribed\nAnn,ann@x.io,Yes\nBo,bo@x.io,\n');
assert.deepEqual(parseCsv(fs.readFileSync(csheet, 'utf8')).map(r => !!r.unsubscribed), [true, false], 'unsubscribed rows are marked');
fs.rmSync(csheet);

// stats: the site's counts by code, joined back to the sheet on the laptop; other campaigns and test codes left out
const sdata = { codes: [
  { campaign: 'sheet1_2026-12-01', code: 'AnnCode12345', opens: 2, visits: 1, clicks: 2, video_clicks: 1, book_clicks: 1, plays: 1, watched_pct: 75, unsubscribed: 0, last_seen: '2026-12-08T10:00:00Z' },
  { campaign: 'sheet1_2026-12-01', code: 'TestCode1234', opens: 1 },
  { campaign: 'other', code: 'BoCode123456', opens: 1 },
] };
const joined = joinStats([{ firstName: 'Ann', email: 'ann@x.io', code: 'AnnCode12345' }, { firstName: 'Bo', email: 'bo@x.io', code: 'BoCode123456' }], sdata, 'sheet1_2026-12-01');
assert.deepEqual(joined.map(p => [p.email, p.opened, p.clicked, p.video, p.booked_click, p.watched, p.unsubscribed]),
  [['ann@x.io', true, true, true, true, '75%', false], ['bo@x.io', false, false, false, false, '', false]]);
let asked;
const got = await fetchStats(tracked, 'tok', async (url, opt) => { asked = [url, opt.headers]; return { ok: true, status: 200, json: async () => sdata }; });
assert.equal(asked[0], 'https://go.example.com/stats?k=sheet1_2026-12-01', 'no statsBase: stats from base'); assert.equal(got, sdata);
assert.equal(asked[1].authorization, 'Bearer tok');
assert.match(asked[1]['user-agent'], /^voiceowl-campaign-cli/, 'a named user agent (workers.dev Browser Integrity Check)');
assert.ok(!('cf-access-client-id' in asked[1]), 'no Access headers without a service token');
// statsBase: the private stats Worker; Access service token sent when set
const priv = { ...tracked, track: { ...tracked.track, statsBase: 'https://voiceowl-stats.x.workers.dev' } };
await fetchStats(priv, 'tok', async (url, opt) => { asked = [url, opt.headers]; return { ok: true, status: 200, json: async () => sdata }; }, { id: 'cid.access', secret: 'csecret' });
assert.equal(asked[0], 'https://voiceowl-stats.x.workers.dev/stats?k=sheet1_2026-12-01');
assert.equal(asked[1]['cf-access-client-id'], 'cid.access'); assert.equal(asked[1]['cf-access-client-secret'], 'csecret');
await assert.rejects(fetchStats(priv, 'tok', async () => ({ ok: false, status: 302 })), /CAMPAIGN_ACCESS_CLIENT_ID/, 'an Access login redirect says what is missing');
await assert.rejects(fetchStats(tracked, ''), /CAMPAIGN_STATS_TOKEN/);

fs.rmSync(dir, { recursive: true });
console.log('campaign tests passed');
