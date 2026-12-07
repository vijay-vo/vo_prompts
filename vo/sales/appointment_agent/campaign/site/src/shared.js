// Shared by the public Worker (src/index.js) and the private stats Worker (stats/src/index.js).
export const CODE_RE = /^[A-Za-z0-9_-]{8,32}$/;
export const CAMPAIGN_RE = /^[a-z0-9_-]{1,64}$/;
export const NO_STORE = { 'cache-control': 'no-store, max-age=0' };
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
