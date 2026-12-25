// プレイヤーの総力の内訳（MightPulse の power stats・2026-12-18 に公開）。
// ・GET /v1/players/stats?ids=…（50人まで・1人1回分）で、兵士・建築・研究・英雄・英雄装備・領主装備・領主宝石・ペット・マスターの
//   値と王国内の順位を取る。1人の値は MightPulse 側で2時間に1回まで更新される。
// ・最新の値（player_power_stats）と、1日1件の記録（player_power_stats_daily・90日分）を保存して、伸びを出す。
// ・今まで内訳は王国ランキング（各上位100人）からしか取れず、100位圏外の人は空だった。これで誰でも出せる。
// ・ランキングの項目と名前がそのまま同じ7つは、ランキングに値が無いときだけ埋める。英雄の3つは、ランキングの4つ（英雄総力・英雄全体総力・
//   装備除外・装備込み）のどれに当たるか確かめられていないので、当てはめずに別の行で出す。
import { collectMightPulseThroughGuards } from "./data-collection-engine.js";

export const POWER_STAT_KEYS = Object.freeze(["troop_power", "building_power", "research_power", "hero_power", "hero_gear_power", "hero_total_power", "governor_gear_power", "governor_charm_power", "pet_power", "master_power"]);
export const POWER_STAT_LABELS = Object.freeze({
  troop_power: "部隊総力", building_power: "建物総力", research_power: "研究総力",
  hero_power: "英雄（装備なし）", hero_gear_power: "英雄装備", hero_total_power: "英雄＋英雄装備",
  governor_gear_power: "領主装備", governor_charm_power: "領主宝石", pet_power: "ペット総合実力", master_power: "マスター全体総力"
});
// 王国ランキングの項目と同じもの（名前も意味も同じ）。英雄の3つは入れない。
export const POWER_STAT_TO_BOARD = Object.freeze({ troop_power: "troop_power", building_power: "building_power", research_power: "research_power", governor_gear_power: "gov_gear", governor_charm_power: "gov_charm", pet_power: "pet_power", master_power: "master_power" });
// 当てはめない英雄の3つは、この key で別の行に出す
export const POWER_STAT_OWN_KEYS = Object.freeze({ hero_power: "ps_hero", hero_gear_power: "ps_hero_gear", hero_total_power: "ps_hero_total" });

export const POWER_STATS_STALE_SECONDS = 6 * 3600;   // 画面を開いたとき、これより古ければ裏で取り直す
export const POWER_STATS_DAILY_SECONDS = 20 * 3600;  // 毎日の記録：これより古い登録者を取り直す
export const POWER_STATS_QUEUE_RETRY_SECONDS = 2 * 3600;
export const POWER_STATS_HISTORY_DAYS = 90;
const BATCH = 50;

// MightPulse の stats → { key: { value, rank } }（数字でないもの・null は入れない）
export function normalizePowerStats(stats) {
  if (!stats || typeof stats !== "object") return null;
  const out = {};
  for (const k of POWER_STAT_KEYS) {
    const s = stats[k];
    const v = Number(s?.value);
    if (s && Number.isFinite(v)) out[k] = { value: v, rank: Number.isFinite(Number(s.rank)) ? Number(s.rank) : null };
  }
  return Object.keys(out).length ? out : null;
}

const dayOf = sec => new Date((sec + 9 * 3600) * 1000).toISOString().slice(0, 10); // 日本時間の日付

// 保存：最新と、その日の1件（同じ日なら上書き）
export async function savePowerStats(db, entries, now = Math.floor(Date.now() / 1000)) {
  const stmts = [];
  for (const e of entries) {
    const stats = normalizePowerStats(e.stats);
    const id = String(e.governor_id ?? "").trim();
    if (!stats || !/^\d{3,20}$/.test(id)) continue;
    const at = Number(e.stats?.updated_at) ? Math.floor(Number(e.stats.updated_at)) : now;
    const json = JSON.stringify(stats);
    stmts.push(db.prepare("INSERT INTO player_power_stats (governor_id, kid, stats_json, stats_updated_at, fetched_at, queued_at) VALUES (?, ?, ?, ?, ?, NULL) ON CONFLICT(governor_id) DO UPDATE SET kid = excluded.kid, stats_json = excluded.stats_json, stats_updated_at = excluded.stats_updated_at, fetched_at = excluded.fetched_at, queued_at = NULL").bind(id, Number(e.kid) || null, json, at, now));
    stmts.push(db.prepare("INSERT INTO player_power_stats_daily (governor_id, day, stats_json, stats_updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(governor_id, day) DO UPDATE SET stats_json = excluded.stats_json, stats_updated_at = excluded.stats_updated_at").bind(id, dayOf(at), json, at));
  }
  // 内訳がまだ無い人（MightPulse が初めて集めているところ）：10分後に取り直せるよう、取りに行った時刻を少し古くして残す。
  // 内訳が前にあった人の値は消さない（fetched_at だけ）。
  for (const e of entries) {
    const id = String(e.governor_id ?? "").trim();
    if (!normalizePowerStats(e.stats) && /^\d{3,20}$/.test(id)) stmts.push(db.prepare("INSERT INTO player_power_stats (governor_id, kid, stats_json, stats_updated_at, fetched_at, queued_at) VALUES (?, ?, NULL, NULL, ?, ?) ON CONFLICT(governor_id) DO UPDATE SET fetched_at = excluded.fetched_at, queued_at = CASE WHEN player_power_stats.stats_json IS NULL THEN COALESCE(player_power_stats.queued_at, excluded.queued_at) ELSE player_power_stats.queued_at END").bind(id, Number(e.kid) || null, now - POWER_STATS_STALE_SECONDS + 600, now));
  }
  if (stmts.length) await db.batch(stmts);
  return stmts.length;
}

export async function loadPowerStats(db, ids) {
  const out = new Map();
  const list = [...new Set((ids || []).map(String).filter(x => /^\d{3,20}$/.test(x)))];
  for (let i = 0; i < list.length; i += 90) {
    const chunk = list.slice(i, i + 90);
    const { results = [] } = await db.prepare(`SELECT governor_id, kid, stats_json, stats_updated_at, fetched_at FROM player_power_stats WHERE governor_id IN (${chunk.map(() => "?").join(",")})`).bind(...chunk).all().catch(() => ({ results: [] }));
    for (const r of results) {
      let stats = null; try { stats = r.stats_json ? JSON.parse(r.stats_json) : null; } catch {}
      out.set(String(r.governor_id), { stats, kid: r.kid, statsUpdatedAt: r.stats_updated_at, fetchedAt: Number(r.fetched_at) || 0 });
    }
  }
  return out;
}

// 取り直しが要る人（まだ無い・古い）
export function stalePowerStatIds(ids, stored, now = Math.floor(Date.now() / 1000), maxAge = POWER_STATS_STALE_SECONDS) {
  return [...new Set((ids || []).map(String))].filter(id => /^\d{3,20}$/.test(id) && !(stored.get(id)?.fetchedAt > now - maxAge));
}

// MightPulse から取って保存する（API Pool のキーを使う）。50人ずつ。
export async function fetchPowerStats(env, ids, { purpose = "PLAYER_POWER_STATS", reserveKeys = 1, collect = collectMightPulseThroughGuards, now = () => Math.floor(Date.now() / 1000), wait = 0 } = {}) {
  const list = [...new Set((ids || []).map(String).filter(x => /^\d{3,20}$/.test(x)))];
  const summary = { requested: list.length, saved: 0, pending: 0, notFound: 0, failed: 0, errors: [] };
  for (let i = 0; i < list.length; i += BATCH) {
    const chunk = list.slice(i, i + BATCH);
    try {
      const { result } = await collect(env, { path: "/players/stats", endpoint: "/players/stats", query: wait > 0 ? { ids: chunk.join(","), wait: String(Math.min(30, Math.floor(wait))) } : { ids: chunk.join(",") }, targetType: "PLAYER", targetId: chunk[0], purpose, reserveKeys, useGlobalSemaphore: false });
      const body = result?.data || {};
      const players = Array.isArray(body.players) ? body.players : (body.stats !== undefined && body.governor_id ? [body] : []);
      await savePowerStats(env.DB, players, now());
      summary.saved += players.filter(p => normalizePowerStats(p.stats)).length;
      summary.pending += Array.isArray(body.pending) ? body.pending.length : 0;
      summary.notFound += Array.isArray(body.not_found) ? body.not_found.length : 0;
      summary.failed += Array.isArray(body.failed) ? body.failed.length : 0;
    } catch (error) {
      summary.errors.push(String(error?.code || error?.message || error).slice(0, 120));
      if (String(error?.code) === "NO_API_POOL_KEY_AVAILABLE") break;
    }
  }
  return summary;
}

// 比較・プレイヤーの表に足す行（ランキングの値が無いときだけ埋める。英雄の3つは別の行）
export function powerStatLeaderboardEntries(stats, existingKeys = new Set(), { observedAt = null } = {}) {
  if (!stats) return [];
  const out = [];
  for (const k of POWER_STAT_KEYS) {
    const s = stats[k];
    if (!s) continue;
    const key = POWER_STAT_TO_BOARD[k] || POWER_STAT_OWN_KEYS[k];
    if (!key || existingKeys.has(key)) continue;
    const label = POWER_STAT_LABELS[k];
    out.push({ key, board: key, name: label, label, value: s.value, kingdom_rank: s.rank, kingdom_rank_label: s.rank == null ? null : "#" + s.rank, observed_at: observedAt, source_observed_at: observedAt, source: "power_stats" });
  }
  return out;
}

// 伸び：今の値と、N日前（その日以前でいちばん近い記録）の差
export async function loadPowerStatsGrowth(db, id, { now = Math.floor(Date.now() / 1000), periods = [7, 30] } = {}) {
  const { results = [] } = await db.prepare("SELECT day, stats_json FROM player_power_stats_daily WHERE governor_id = ? AND day >= ? ORDER BY day ASC").bind(String(id), dayOf(now - (Math.max(...periods) + 1) * 86400)).all().catch(() => ({ results: [] }));
  const rows = results.map(r => { try { return { day: r.day, stats: JSON.parse(r.stats_json) }; } catch { return null; } }).filter(Boolean);
  if (!rows.length) return null;
  const latest = rows[rows.length - 1];
  const growth = {};
  for (const p of periods) {
    const target = dayOf(now - p * 86400);
    const base = [...rows].reverse().find(r => r.day <= target);
    if (!base || base.day === latest.day) continue;
    growth[p] = { from: base.day, diff: Object.fromEntries(POWER_STAT_KEYS.filter(k => latest.stats[k] && base.stats[k]).map(k => [k, latest.stats[k].value - base.stats[k].value])) };
  }
  return { latestDay: latest.day, growth };
}

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const compact = n => { const a = Math.abs(n); const f = (d, s) => (n / d).toFixed(a / d >= 100 ? 0 : 1).replace(/\.0$/, "") + s; return a >= 1e9 ? f(1e9, "B") : a >= 1e6 ? f(1e6, "M") : a >= 1e3 ? f(1e3, "K") : String(Math.round(n)); };
const signed = n => (n > 0 ? "+" : n < 0 ? "−" : "±") + compact(Math.abs(n));

// プレイヤーページの「総力の内訳」
export function renderPowerStatsSection(entry, growthInfo, { pending = false } = {}) {
  const stats = entry?.stats;
  if (!stats) return pending ? '<section class="card ps-card"><h2>総力の内訳</h2><p class="muted">内訳を取得しています。少し待ってから開き直すと出ます。</p></section>' : "";
  const g7 = growthInfo?.growth?.[7]?.diff || {}, g30 = growthInfo?.growth?.[30]?.diff || {};
  const rows = POWER_STAT_KEYS.filter(k => stats[k]).map(k => `<tr><th>${esc(POWER_STAT_LABELS[k])}</th><td>${esc(compact(stats[k].value))}</td><td>${stats[k].rank != null ? esc(stats[k].rank) + "位" : "—"}</td><td>${g7[k] != null ? esc(signed(g7[k])) : "—"}</td><td>${g30[k] != null ? esc(signed(g30[k])) : "—"}</td></tr>`).join("");
  const at = entry.statsUpdatedAt ? new Date((entry.statsUpdatedAt + 9 * 3600) * 1000).toISOString().slice(0, 16).replace("T", " ") : "";
  return `<section class="card ps-card"><h2>総力の内訳</h2><div class="ps-table" style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr><th>項目</th><th>値</th><th>王国内の順位</th><th>7日の伸び</th><th>30日の伸び</th></tr></thead><tbody>${rows}</tbody></table></div><p class="muted" style="font-size:11px">${at ? esc(at) + "（日本時間）時点。" : ""}伸びは EagleEye が毎日記録した値との差です（記録が足りないときは「—」）。</p></section>`;
}

// 毎日：登録者（user_player_links の ACTIVE）のうち、20時間より古い人を取り直す。1回あたり maxPerRun 人まで（5分ごとの cron で少しずつ）。
export async function runPowerStatsDailyRefresh(env, { now = Math.floor(Date.now() / 1000), maxPerRun = 100, fetch = fetchPowerStats } = {}) {
  if (!env?.DB) return { skipped: "NO_DB" };
  const { results = [] } = await env.DB.prepare(
    "SELECT DISTINCT l.governor_id AS id FROM user_player_links l LEFT JOIN player_power_stats s ON s.governor_id = l.governor_id WHERE l.status = 'ACTIVE' AND (s.fetched_at IS NULL OR s.fetched_at < ? OR (s.stats_json IS NULL AND s.fetched_at < ?)) LIMIT ?"
  ).bind(now - POWER_STATS_DAILY_SECONDS, now - POWER_STATS_STALE_SECONDS, maxPerRun).all().catch(() => ({ results: [] }));
  // 古い記録を消す（90日より前・1時間に1回）
  if (Math.floor(now / 60) % 60 < 5) await env.DB.prepare("DELETE FROM player_power_stats_daily WHERE day < ?").bind(dayOf(now - POWER_STATS_HISTORY_DAYS * 86400)).run().catch(() => {});
  // 予約中（MightPulse がまだ集めていない）の人：予約から2時間のあいだ、10分おきに取り直す（同盟比較・6人比較などで初めて調べた人）
  const { results: queued = [] } = await env.DB.prepare(
    "SELECT governor_id AS id FROM player_power_stats WHERE stats_json IS NULL AND queued_at > ? AND fetched_at < ? ORDER BY queued_at LIMIT ?"
  ).bind(now - POWER_STATS_QUEUE_RETRY_SECONDS, now - POWER_STATS_STALE_SECONDS, maxPerRun).all().catch(() => ({ results: [] }));
  // 予約中の人は wait を付ける：付けないと MightPulse は予約し直すだけで、何度呼んでも空のまま（2026-12-25 本番で確認。wait=20 なら全員取れた）
  const queuedIds = [...new Set(queued.map(r => String(r.id)))].slice(0, maxPerRun);
  const dailyIds = [...new Set(results.map(r => String(r.id)))].filter(id => !queuedIds.includes(id)).slice(0, Math.max(0, maxPerRun - queuedIds.length));
  if (!queuedIds.length && !dailyIds.length) return { refreshed: 0 };
  const out = {};
  if (queuedIds.length) out.queued = await fetch(env, queuedIds, { purpose: "PLAYER_POWER_STATS_QUEUED", reserveKeys: 2, wait: 20 });
  if (dailyIds.length) out.daily = await fetch(env, dailyIds, { purpose: "PLAYER_POWER_STATS_DAILY", reserveKeys: 2 });
  return out;
}

// 管理：内訳が取れない人の原因を見る（MightPulse の返事をそのまま要約して返す・2026-12-21）。取れた分は保存もする。
export async function inspectPowerStats(env, ids, { wait = 0, collect = collectMightPulseThroughGuards, now = Math.floor(Date.now() / 1000) } = {}) {
  const list = [...new Set((ids || []).map(String).filter(x => /^\d{3,20}$/.test(x)))].slice(0, BATCH);
  if (!list.length) return { ok: false, error: "IDS_REQUIRED" };
  const query = { ids: list.join(",") };
  if (wait > 0) query.wait = String(Math.min(30, Math.floor(wait)));
  const { result } = await collect(env, { path: "/players/stats", endpoint: "/players/stats", query, targetType: "PLAYER", targetId: list[0], purpose: "ADMIN_POWER_STATS_INSPECT", reserveKeys: 0, useGlobalSemaphore: false });
  const body = result?.data || {};
  const players = Array.isArray(body.players) ? body.players : [];
  await savePowerStats(env.DB, players, now);
  return {
    ok: true,
    requested: list.length,
    refresh: body.refresh ?? null,
    pending: body.pending ?? null,
    not_found: body.not_found ?? null,
    failed: body.failed ?? null,
    retry_after: body.retry_after ?? null,
    players: players.map(p => ({ governor_id: String(p.governor_id ?? ""), kid: p.kid ?? null, has_stats: Boolean(normalizePowerStats(p.stats)), stats_null: p.stats == null, refresh: p.refresh ?? null, fresh: p.fresh ?? null, retry_after: p.retry_after ?? null, keys: Object.keys(p).filter(k => k !== "stats") })),
    top_keys: Object.keys(body)
  };
}
