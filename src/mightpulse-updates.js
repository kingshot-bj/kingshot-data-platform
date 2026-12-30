// MightPulse（総力・ランキングなどの API の提供元）の更新のお知らせを自動で取り込み、活用まで回す（主人 2026-12-18）。
// 1. 5分ごとに、EagleEye Support の #マイトパルスupdate情報 の新しい投稿を読む（ボットに「チャンネルを見る」「メッセージ履歴を読む」が必要）。
//    チャンネルは MIGHTPULSE_UPDATES_CHANNEL_ID があればそれ、無ければサポートサーバーから名前（「マイトパルス」を含む）で探す。
// 2. 投稿を D1（mightpulse_updates）に保存する。
// 3. 新しい投稿ごとに GitHub Actions の mightpulse-update.yml を動かす（鍵は SOCIAL_GITHUB_DISPATCH_TOKEN）。
//    Actions では Issue に記録し、Claude が「EagleEye で使えるか」を判断して、使えるなら実装して PR を作る。マージは主人が決める。
const DISCORD_API = "https://discord.com/api/v10";
export const MIGHTPULSE_UPDATE_WORKFLOW = Object.freeze({ owner: "kingshot-bj", repo: "kingshot-data-platform", workflow: "mightpulse-update.yml", ref: "main" });
export const MIGHTPULSE_CHANNEL_NAME_RE = /マイトパルス|mightpulse/i;
const MAX_TEXT = 6000; // Actions に渡す1投稿の長さ（workflow_dispatch の入力の上限より十分小さく）
const MAX_DISPATCH_PER_RUN = 3;
const MAX_DISPATCH_ATTEMPTS = 5;

const idOk = v => /^\d{15,22}$/.test(String(v || "").trim());
async function getState(db, key) { return (await db.prepare("SELECT value FROM mightpulse_update_state WHERE key = ?").bind(key).first())?.value || null; }
async function setState(db, key, value, now) {
  await db.prepare("INSERT INTO mightpulse_update_state (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at").bind(key, String(value), now).run();
}
function discordHeaders(env) { return { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, "user-agent": "EagleEye (eagleeye-ks.com)" }; }

// 投稿の文（本文・埋め込み・添付の名前）を1つの文にする
export function mightPulseMessageText(m) {
  const parts = [m?.content || ""];
  for (const e of m?.embeds || []) { parts.push(e?.title || "", e?.description || ""); for (const f of e?.fields || []) parts.push(`${f?.name || ""}\n${f?.value || ""}`); if (e?.url) parts.push(e.url); }
  for (const s of m?.message_snapshots || []) parts.push(mightPulseMessageText(s?.message || {}));
  for (const a of m?.attachments || []) if (a?.url) parts.push(`[添付] ${a.filename || ""} ${a.url}`);
  return parts.map(p => String(p).trim()).filter(Boolean).join("\n\n").slice(0, MAX_TEXT);
}

async function resolveChannel(env, fetchImpl, now) {
  if (idOk(env?.MIGHTPULSE_UPDATES_CHANNEL_ID)) return String(env.MIGHTPULSE_UPDATES_CHANNEL_ID).trim();
  const cached = await getState(env.DB, "channel");
  if (idOk(cached)) return cached;
  const guild = String(env?.DISCORD_SUPPORT_GUILD_ID || "").trim();
  if (!idOk(guild)) return null;
  const res = await fetchImpl(`${DISCORD_API}/guilds/${guild}/channels`, { headers: discordHeaders(env) });
  if (!res.ok) throw new Error(`discord channels: HTTP ${res.status}`);
  const hit = (await res.json()).find(c => c?.type === 0 || c?.type === 5 ? MIGHTPULSE_CHANNEL_NAME_RE.test(String(c.name || "")) : false);
  if (!hit) return null;
  await setState(env.DB, "channel", hit.id, now);
  return String(hit.id);
}

// 新しい投稿を読んで保存する。初めての回は直近の20件。
export async function readMightPulseUpdates(env, { fetchImpl = fetch, now = Math.floor(Date.now() / 1000) } = {}) {
  if (!env?.DISCORD_BOT_TOKEN || !env?.DB) return { skipped: "NOT_CONFIGURED" };
  const channel = await resolveChannel(env, fetchImpl, now);
  if (!channel) return { skipped: "NO_CHANNEL" };
  const after = await getState(env.DB, "cursor");
  const res = await fetchImpl(`${DISCORD_API}/channels/${channel}/messages?limit=${after ? 50 : 20}${after ? `&after=${after}` : ""}`, { headers: discordHeaders(env) });
  if (res.status === 404 && !idOk(env?.MIGHTPULSE_UPDATES_CHANNEL_ID)) await env.DB.prepare("DELETE FROM mightpulse_update_state WHERE key = 'channel'").run();
  if (!res.ok) throw new Error(`discord messages: HTTP ${res.status}`);
  const messages = await res.json();
  if (!Array.isArray(messages) || !messages.length) return { read: 0, saved: 0 };
  const posts = messages.filter(m => m.type == null || m.type === 0 || m.type === 19);
  // 本文の無い投稿があれば MESSAGE CONTENT INTENT が切れている。カーソルを進めず、オンになったら読み直す（gift-codes.js と同じ）
  if (posts.some(m => !mightPulseMessageText(m))) { console.warn("mightpulse_updates_no_content"); return { read: messages.length, saved: 0, noContent: true }; }
  let saved = 0;
  for (const m of posts) {
    const postedAt = Math.floor(Date.parse(m.timestamp || "") / 1000) || null;
    const r = await env.DB.prepare("INSERT OR IGNORE INTO mightpulse_updates (message_id, posted_at, content, saved_at) VALUES (?, ?, ?, ?)").bind(String(m.id), postedAt, mightPulseMessageText(m), now).run();
    saved += r?.meta?.changes || 0;
  }
  const newest = messages.map(m => String(m.id)).sort((a, b) => (BigInt(a) > BigInt(b) ? -1 : 1))[0];
  await setState(env.DB, "cursor", newest, now);
  return { read: messages.length, saved };
}

// まだ Actions に渡していない投稿を古い順に渡す
export async function dispatchMightPulseUpdates(env, { fetchImpl = fetch, now = Math.floor(Date.now() / 1000), max = MAX_DISPATCH_PER_RUN } = {}) {
  const token = String(env?.SOCIAL_GITHUB_DISPATCH_TOKEN || "").trim();
  if (!token) return { skipped: "NO_GITHUB_TOKEN" };
  const { results = [] } = await env.DB.prepare("SELECT message_id, posted_at, content FROM mightpulse_updates WHERE dispatched_at IS NULL AND dispatch_attempts < ? ORDER BY message_id LIMIT ?").bind(MAX_DISPATCH_ATTEMPTS, max).all();
  const w = MIGHTPULSE_UPDATE_WORKFLOW;
  let sent = 0;
  for (const u of results) {
    const res = await fetchImpl(`https://api.github.com/repos/${w.owner}/${w.repo}/actions/workflows/${w.workflow}/dispatches`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "EagleEyeMightPulseUpdates/1.0", "content-type": "application/json" },
      body: JSON.stringify({ ref: w.ref, inputs: { message_id: String(u.message_id), posted_at: u.posted_at ? new Date(u.posted_at * 1000).toISOString() : "", text: String(u.content || "") } })
    }).catch(() => null);
    const ok = res && (res.status === 204 || res.ok);
    if (ok) { await env.DB.prepare("UPDATE mightpulse_updates SET dispatched_at = ?, dispatch_error = NULL, dispatch_attempts = dispatch_attempts + 1 WHERE message_id = ?").bind(now, u.message_id).run(); sent++; }
    else { await env.DB.prepare("UPDATE mightpulse_updates SET dispatch_error = ?, dispatch_attempts = dispatch_attempts + 1 WHERE message_id = ?").bind(res ? `HTTP ${res.status}` : "GITHUB_UNAVAILABLE", u.message_id).run(); break; }
  }
  return { pending: results.length, sent };
}

// ---- API の説明ページ（https://api.mightpulse.com/）の変更 ----
// お知らせのあとで説明ページに載ることがある（2026-12-22 の人気度・古代の試練）。6時間おきにページを読み、
// 文が増えた・消えたら、その差分をお知らせと同じ流れ（mightpulse_updates → Actions → Claude が判断・PR）に乗せる（主人 2026-12-30）。
export const MIGHTPULSE_DOCS_URL = "https://api.mightpulse.com/";
const DOCS_INTERVAL_SECONDS = 6 * 3600;

// ページの HTML → 比べるための文の並び（スクリプト・スタイルは除く）
export function docsSentences(html) {
  const text = String(html || "")
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|li|h[1-6]|tr|div|pre|section)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  return text.split(/\n|(?<=[.!?])\s+(?=[A-Z])/).map(x => x.replace(/\s+/g, " ").trim()).filter(x => x.length >= 3);
}

// 前回との差分（増えた文・消えた文）。同じなら null。
export function docsDiff(before, after) {
  const a = new Set(before || []), b = new Set(after || []);
  const added = [...b].filter(x => !a.has(x)), removed = [...a].filter(x => !b.has(x));
  if (!added.length && !removed.length) return null;
  return { added, removed };
}

export async function checkMightPulseDocs(env, { fetchImpl = fetch, now = Math.floor(Date.now() / 1000) } = {}) {
  if (!env?.DB) return { skipped: "NOT_CONFIGURED" };
  const last = Number(await getState(env.DB, "docs_checked_at")) || 0;
  if (last && now - last < DOCS_INTERVAL_SECONDS) return { skipped: "NOT_YET" };
  await setState(env.DB, "docs_checked_at", now, now);
  const res = await fetchImpl(MIGHTPULSE_DOCS_URL, { headers: { "user-agent": "EagleEye (eagleeye-ks.com)" } });
  if (!res.ok) throw new Error(`mightpulse docs: HTTP ${res.status}`);
  const sentences = docsSentences(await res.text());
  if (sentences.length < 50) return { skipped: "TOO_SHORT", sentences: sentences.length }; // 壊れたページ・エラーページで「全部消えた」と言わない
  let before = null; try { before = JSON.parse(await getState(env.DB, "docs_sentences") || "null"); } catch {}
  await setState(env.DB, "docs_sentences", JSON.stringify(sentences), now);
  if (!Array.isArray(before)) return { baseline: true, sentences: sentences.length }; // 初めての回は記録だけ
  const diff = docsDiff(before, sentences);
  if (!diff) return { changed: false };
  const content = [
    `MightPulse の API の説明ページ（${MIGHTPULSE_DOCS_URL}）が変わりました。`,
    diff.added.length ? `\n## 増えた文（${diff.added.length}）\n` + diff.added.map(x => "+ " + x).join("\n") : "",
    diff.removed.length ? `\n## 消えた文（${diff.removed.length}）\n` + diff.removed.map(x => "- " + x).join("\n") : ""
  ].join("\n").slice(0, 6000);
  const id = `docs-${new Date(now * 1000).toISOString().slice(0, 16).replace(/[-:T]/g, "")}`;
  await env.DB.prepare("INSERT OR IGNORE INTO mightpulse_updates (message_id, posted_at, content, saved_at) VALUES (?, ?, ?, ?)").bind(id, now, content, now).run();
  return { changed: true, added: diff.added.length, removed: diff.removed.length };
}

export async function runMightPulseUpdates(env, opts = {}) {
  const read = await readMightPulseUpdates(env, opts).catch(error => ({ error: error?.message || String(error) }));
  if (read.error) console.warn("mightpulse_updates_read_failed", read.error);
  const docs = await checkMightPulseDocs(env, opts).catch(error => ({ error: error?.message || String(error) }));
  if (docs.error) console.warn("mightpulse_docs_check_failed", docs.error);
  const dispatched = env?.DB ? await dispatchMightPulseUpdates(env, opts) : { skipped: "NOT_CONFIGURED" };
  return { read, docs, dispatched };
}

export async function listMightPulseUpdates(db, limit = 30) {
  const { results = [] } = await db.prepare("SELECT message_id, posted_at, content, saved_at, dispatched_at, dispatch_error FROM mightpulse_updates ORDER BY message_id DESC LIMIT ?").bind(limit).all();
  return results;
}
