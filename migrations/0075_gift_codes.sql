-- EagleEye / D1
-- Migration 0075: gift codes found from public lists (kingshot.net / kingshotmastery.com) or added by OWNER/ADMIN.
-- Issue #451. Redemptions (gift_redemptions) come in a later migration.
CREATE TABLE IF NOT EXISTS gift_codes (
  code TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'CANDIDATE'
    CHECK (status IN ('CANDIDATE', 'ACTIVE', 'INVALID', 'EXPIRED', 'DISABLED')),
  sources TEXT NOT NULL DEFAULT '',
  first_seen_at INTEGER NOT NULL,
  last_listed_at INTEGER,
  expires_at INTEGER,
  verified_at INTEGER,
  added_by_user_id TEXT,
  note TEXT,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_gift_codes_status ON gift_codes(status, first_seen_at DESC);

-- Where each feed was last read (Discord: the last message id in the channel that receives the followed announcements).
CREATE TABLE IF NOT EXISTS gift_code_feed_state (
  source TEXT PRIMARY KEY,
  cursor TEXT,
  updated_at INTEGER NOT NULL
);
