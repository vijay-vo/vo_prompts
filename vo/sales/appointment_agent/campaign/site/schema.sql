-- One row per thing a recipient did. No email address is ever stored here: a recipient is only an opaque code,
-- and the code -> email list stays on the laptop (the Code column of the git-ignored sheet).
-- type: open | visit | click | play | progress | unsubscribe
-- detail: the link id for a click (video, book, site, linkedin; "book:page" from the landing page),
--         25/50/75/100 for progress
-- bot: 1 when the hit looks like a mail scanner, link preview or prefetch; kept, but left out of the counts
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign TEXT NOT NULL,
  code TEXT NOT NULL,
  type TEXT NOT NULL,
  detail TEXT,
  ts TEXT NOT NULL,
  country TEXT,
  ua_class TEXT,
  bot INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS events_campaign_code ON events (campaign, code);
CREATE INDEX IF NOT EXISTS events_campaign_type ON events (campaign, type);
