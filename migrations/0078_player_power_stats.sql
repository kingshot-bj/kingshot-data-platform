-- EagleEye / D1
-- Migration 0078: player power breakdown from MightPulse power stats (/v1/players/stats, public 2026-12-18).
-- Latest per player, plus one record per player per day (Japan date) kept 90 days to show growth.
CREATE TABLE IF NOT EXISTS player_power_stats (
  governor_id TEXT PRIMARY KEY,
  kid INTEGER,
  stats_json TEXT,
  stats_updated_at INTEGER,
  fetched_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS player_power_stats_daily (
  governor_id TEXT NOT NULL,
  day TEXT NOT NULL,
  stats_json TEXT NOT NULL,
  stats_updated_at INTEGER,
  PRIMARY KEY (governor_id, day)
);
CREATE INDEX IF NOT EXISTS idx_player_power_stats_daily_day ON player_power_stats_daily(day);
