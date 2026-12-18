-- MightPulse（API の提供元）の更新のお知らせ。Discord の EagleEye Support の #マイトパルスupdate情報 にフォローして転送されてくる投稿を保存する。
-- 新しい投稿は GitHub Actions（mightpulse-update.yml）に渡し、Claude が「EagleEye で使えるか」を判断して、使えるなら PR まで作る（マージは主人）。
CREATE TABLE IF NOT EXISTS mightpulse_updates (
  message_id TEXT PRIMARY KEY,
  posted_at INTEGER,
  content TEXT NOT NULL,
  saved_at INTEGER NOT NULL,
  dispatched_at INTEGER,
  dispatch_error TEXT,
  dispatch_attempts INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_mightpulse_updates_pending ON mightpulse_updates (dispatched_at, saved_at);
CREATE TABLE IF NOT EXISTS mightpulse_update_state (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
