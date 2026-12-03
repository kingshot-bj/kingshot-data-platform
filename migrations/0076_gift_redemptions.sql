-- EagleEye / D1
-- Migration 0076: one row per (gift code, player) redemption attempt result (Issue #451).
CREATE TABLE IF NOT EXISTS gift_redemptions (
  code TEXT NOT NULL,
  governor_id TEXT NOT NULL,
  kingdom_id INTEGER,
  status TEXT NOT NULL
    CHECK (status IN ('PENDING', 'SUCCESS', 'ALREADY', 'USER_ERROR', 'CODE_INVALID', 'CODE_EXPIRED', 'BUSY', 'TIMEOUT', 'UNKNOWN')),
  err_code TEXT,
  msg TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  requested_by TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (code, governor_id)
);
CREATE INDEX IF NOT EXISTS idx_gift_redemptions_player ON gift_redemptions(governor_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_gift_redemptions_status ON gift_redemptions(code, status);
