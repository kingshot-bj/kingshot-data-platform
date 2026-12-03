-- EagleEye / D1
-- Migration 0077: alliances whose whole roster receives gift codes (OWNER-only for now, Issue #451).
CREATE TABLE IF NOT EXISTS gift_alliance_targets (
  kid INTEGER NOT NULL,
  alliance TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  added_by_user_id TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (kid, alliance)
);
