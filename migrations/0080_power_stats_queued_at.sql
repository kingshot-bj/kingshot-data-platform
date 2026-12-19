-- 総力の内訳：MightPulse がまだ集めていない（初めての）人を、いつ予約したか。
-- 5分ごとの cron が、予約から2時間のあいだ 10分おきに自動で取り直す（「最新を取得」をもう一度押さなくてよいように・2026-12-19）。
ALTER TABLE player_power_stats ADD COLUMN queued_at INTEGER;
CREATE INDEX IF NOT EXISTS idx_player_power_stats_queued ON player_power_stats (queued_at) WHERE stats_json IS NULL;
