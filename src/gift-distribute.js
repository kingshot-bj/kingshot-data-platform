// ギフトコードの自動配布（Issue #451 の3つ目・2026-12-03）。
// ・領主IDを登録している ADVANCED 以上の会員（user_player_links の ACTIVE・MAIN も SUB も）に、使えるコードを公式の交換センターで交換する。
//   主人の決定（2026-12-03）：ADVANCED 以上には無条件で配布する（本人の申し込みは不要）。BASIC には今は配らない。
// ・同盟ごとの配布：オーナー・管理者が登録した同盟（gift_alliance_targets）のメンバー表にいる全員にも配る（EagleEye を使っていない人も）。
//   主人の決定（2026-12-03）：オーナー・管理者が使える機能（最初はオーナーだけ→同じ日に管理者も）。
// ・管理画面のスイッチがオンのときだけ動く（最初はオフ。主人が「試しに交換」で確かめてからオンにする）。
// ・5分ごとの cron で、1回あたり時間の上限（budgetMs）まで。使えるコードは同時に配る（2026-12-03）。終わらなかった分は次の回に続ける。同時に2つ動かない（ロック）。
// ・まだ本物と確かめていない候補のコードは、まず1人だけで試す。「存在しない」「期限切れ」ならそこで止める。
// ・同じコード・同じIDは1回だけ。成功・交換済み・ID誤り・コードが使えないは終わり。混雑・時間切れは3回まで。
import { loadAllianceRosterIds } from "./kingdom-portal.js";
import { runRedeemBatch, recordRedemption, updateCodeStatusFromResult, openGiftPage, launchGiftBrowser, DEFAULT_REDEEM_OPTIONS } from "./gift-redeem.js";

const STATE = "gift_code_feed_state";
const STOP_CODE = new Set(["CODE_INVALID", "CODE_EXPIRED"]);
export const DISTRIBUTION_DEFAULTS = Object.freeze({ budgetMs: 120000, maxPerRun: 500, lockSeconds: 600, maxAttempts: 3, retryAfterSeconds: 3600, maxRounds: 3 });
// 混雑・時間切れ・不明で 1 回の配布で maxAttempts 回うまくいかなかった人は、retryAfterSeconds たってから次の回でやり直す（合計 maxAttempts×maxRounds 回まで）。
// 以前は 3 回でずっと配らなくなっていた（2026-12-03、主人の KS27TGS が時間切れのまま止まった）。
const UNFINISHED = "r.status IN ('BUSY', 'TIMEOUT', 'PENDING', 'UNKNOWN') AND r.attempts < ? AND (r.attempts % ? <> 0 OR r.updated_at <= ?)";

export async function isAutoRedeemOn(db) {
  const row = await db.prepare(`SELECT cursor FROM ${STATE} WHERE source = 'auto_redeem'`).first().catch(() => null);
  return row?.cursor === "on";
}
export async function setAutoRedeem(db, on, now = Math.floor(Date.now() / 1000)) {
  await db.prepare(`INSERT INTO ${STATE} (source, cursor, updated_at) VALUES ('auto_redeem', ?, ?) ON CONFLICT(source) DO UPDATE SET cursor = excluded.cursor, updated_at = excluded.updated_at`).bind(on ? "on" : "off", now).run();
}

// ロック：取れたら true。前のロックが lockSeconds より古ければ取り直す（途中で止まった回のため）。
async function takeLock(db, now, lockSeconds) {
  const r = await db.prepare(`INSERT INTO ${STATE} (source, cursor, updated_at) VALUES ('distribution_lock', 'locked', ?) ON CONFLICT(source) DO UPDATE SET cursor = 'locked', updated_at = excluded.updated_at WHERE ${STATE}.cursor <> 'locked' OR ${STATE}.updated_at < ?`).bind(now, now - lockSeconds).run();
  return Number(r?.meta?.changes || 0) > 0;
}
async function releaseLock(db, now) {
  await db.prepare(`UPDATE ${STATE} SET cursor = 'free', updated_at = ? WHERE source = 'distribution_lock'`).bind(now).run();
}

// 配る相手：ADVANCED 以上の登録者のうち、このコードがまだ終わっていない人。王国は EagleEye の最新（players.kid）を優先。
export async function loadDistributionTargets(db, code, limit, maxAttempts = DISTRIBUTION_DEFAULTS.maxAttempts, now = Math.floor(Date.now() / 1000)) {
  const { results = [] } = await db.prepare(
    "SELECT l.governor_id AS fid, COALESCE(p.kid, l.kingdom_id) AS kid FROM user_player_links l JOIN users u ON u.user_id = l.user_id LEFT JOIN players p ON p.governor_id = l.governor_id " +
    "WHERE l.status = 'ACTIVE' AND u.status = 'ACTIVE' AND u.role IN ('ADVANCED', 'VIP', 'ADMIN', 'OWNER') AND COALESCE(p.kid, l.kingdom_id) IS NOT NULL AND NOT EXISTS (SELECT 1 FROM gift_redemptions r WHERE r.code = ? AND r.governor_id = l.governor_id " +
    "AND NOT (" + UNFINISHED + ")) GROUP BY l.governor_id ORDER BY MIN(l.created_at) LIMIT ?"
  ).bind(code, maxAttempts * DISTRIBUTION_DEFAULTS.maxRounds, maxAttempts, now - DISTRIBUTION_DEFAULTS.retryAfterSeconds, limit).all();
  return results.map(r => ({ fid: String(r.fid), kid: String(r.kid), code, requestedBy: "self" }));
}

// ---- 同盟ごとの配布（オーナー・管理者）----
export async function listAllianceTargets(db) {
  const { results = [] } = await db.prepare("SELECT kid, alliance, enabled, updated_at FROM gift_alliance_targets ORDER BY kid, alliance").all().catch(() => ({ results: [] }));
  return results;
}
export async function setAllianceTarget(db, { kid, alliance, enabled, userId }, now = Math.floor(Date.now() / 1000)) {
  const k = Number(kid), a = String(alliance || "").trim();
  if (!Number.isInteger(k) || k < 1 || k > 99999 || !/^[A-Za-z0-9]{1,8}$|^\d{1,20}$/.test(a)) return { ok: false, status: 400, error: "INVALID_INPUT" };
  if (enabled) await db.prepare("INSERT INTO gift_alliance_targets (kid, alliance, enabled, added_by_user_id, updated_at) VALUES (?, ?, 1, ?, ?) ON CONFLICT(kid, alliance) DO UPDATE SET enabled = 1, added_by_user_id = excluded.added_by_user_id, updated_at = excluded.updated_at").bind(k, a, String(userId || ""), now).run();
  else await db.prepare("DELETE FROM gift_alliance_targets WHERE kid = ? AND alliance = ?").bind(k, a).run();
  return { ok: true, kid: k, alliance: a };
}

// 同盟のメンバー（保存済みのメンバー表）のうち、このコードがまだ終わっていない人。
export async function loadAllianceDistributionTargets(env, code, limit, { loadRoster = loadAllianceRosterIds, maxAttempts = DISTRIBUTION_DEFAULTS.maxAttempts, now = Math.floor(Date.now() / 1000) } = {}) {
  const out = [];
  for (const t of await listAllianceTargets(env.DB)) {
    if (!t.enabled || out.length >= limit) continue;
    const { ids = [] } = await loadRoster(env, t.kid, t.alliance).catch(() => ({ ids: [] }));
    for (let i = 0; i < ids.length && out.length < limit; i += 90) {
      const chunk = ids.slice(i, i + 90).map(String);
      const { results = [] } = await env.DB.prepare(`SELECT governor_id FROM gift_redemptions r WHERE code = ? AND governor_id IN (${chunk.map(() => "?").join(",")}) AND NOT (${UNFINISHED})`).bind(code, ...chunk, maxAttempts * DISTRIBUTION_DEFAULTS.maxRounds, maxAttempts, now - DISTRIBUTION_DEFAULTS.retryAfterSeconds).all();
      const done = new Set(results.map(r => String(r.governor_id)));
      for (const fid of chunk) if (!done.has(fid) && out.length < limit) out.push({ fid, kid: String(t.kid), code, requestedBy: `alliance:${t.kid}:${t.alliance}` });
    }
  }
  return out;
}

async function liveCodes(db, now) {
  const { results = [] } = await db.prepare("SELECT code, status FROM gift_codes WHERE status IN ('CANDIDATE', 'ACTIVE') AND (expires_at IS NULL OR expires_at > ?) ORDER BY first_seen_at ASC LIMIT 10").bind(now).all();
  return results;
}
async function codeStatus(db, code) {
  return (await db.prepare("SELECT status FROM gift_codes WHERE code = ?").bind(code).first())?.status || null;
}

// cron（5分ごと）から呼ぶ。
// 最後に動いた回の結果を残す（管理画面に「なぜ配られていないか」を出すため。主人 2026-12-03「配布の結果どこにあるん？」）
async function saveLastRun(db, result, at) {
  try {
    await db.prepare(`INSERT INTO ${STATE} (source, cursor, updated_at) VALUES ('distribution_last', ?, ?) ON CONFLICT(source) DO UPDATE SET cursor = excluded.cursor, updated_at = excluded.updated_at`).bind(JSON.stringify(result).slice(0, 2000), at).run();
  } catch {}
}
export async function runGiftDistribution(env, opts = {}) {
  const db = env?.DB;
  const at = Math.floor((opts.now || Date.now)() / 1000);
  let result;
  try {
    result = await distribute(env, opts);
  } catch (error) {
    if (db) await saveLastRun(db, { error: String(error?.message || error).slice(0, 300) }, at);
    throw error;
  }
  // スイッチがオフの間は 5 分ごとに書かない（オフにする前の最後の結果を残す）
  if (db && result?.skipped !== "OFF" && result?.skipped !== "NOT_CONFIGURED") await saveLastRun(db, result, at);
  return result;
}
async function distribute(env, { now = () => Date.now(), launch = launchGiftBrowser, options = {}, budgetMs = DISTRIBUTION_DEFAULTS.budgetMs, maxPerRun = DISTRIBUTION_DEFAULTS.maxPerRun, sleep } = {}) {
  const db = env?.DB;
  if (!db || !env?.BROWSER && launch === launchGiftBrowser) return { skipped: "NOT_CONFIGURED" };
  if (!(await isAutoRedeemOn(db))) return { skipped: "OFF" };
  const nowSec = () => Math.floor(now() / 1000);
  const codes = await liveCodes(db, nowSec());
  if (!codes.length) return { skipped: "NO_CODES" };
  if (!(await takeLock(db, nowSec(), DISTRIBUTION_DEFAULTS.lockSeconds))) return { skipped: "LOCKED" };
  const started = now(); const summary = { codes: {}, processed: 0, targets: {} };
  let browserP = null;
  const browser = () => (browserP = browserP || launch(env));
  try {
    // 配る相手を先にまとめて読む（コードごと）
    const jobs = [];
    for (const { code, status } of codes) {
      const self = await loadDistributionTargets(db, code, maxPerRun, DISTRIBUTION_DEFAULTS.maxAttempts, nowSec());
      const seen = new Set(self.map(t => t.fid));
      const fromAlliances = (await loadAllianceDistributionTargets(env, code, maxPerRun - self.length, { ...(options.loadRoster ? { loadRoster: options.loadRoster } : {}), now: nowSec() })).filter(t => !seen.has(t.fid) && seen.add(t.fid));
      summary.targets[code] = { members: self.length, alliances: fromAlliances.length };
      const targets = [...self, ...fromAlliances];
      if (targets.length) jobs.push({ code, status, targets });
    }
    // コードは同時に配る（主人 2026-12-03「同時に配っちゃえ」）。ただし公式へ同時に送る数は 1 コードずつのときと同じにする：
    // ページを 8 枚開いた日（#460）は時間切れ・不明が出た。→ 全コードを 1 つの列に交互に並べ、ページ 4 枚・送る間隔は全体で共通。
    const base = { ...DEFAULT_REDEEM_OPTIONS, ...options };
    const stopped = new Set();
    const onResult = async (item, r) => {
      summary.processed++;
      const counts = summary.codes[item.code] = summary.codes[item.code] || {};
      counts[r.status] = (counts[r.status] || 0) + 1;
      await recordRedemption(db, item, r, item.attempts, nowSec());
      await updateCodeStatusFromResult(db, item.code, r.status, nowSec());
      if (STOP_CODE.has(r.status)) stopped.add(item.code);
    };
    const overBudget = () => now() - started > budgetMs || summary.processed >= maxPerRun * Math.max(1, jobs.length);
    const run = items => items.length ? runRedeemBatch({ openPage: async () => openGiftPage(await browser()), items, options: base, onResult, skip: item => stopped.has(item.code), shouldStop: overBudget, now, ...(sleep ? { sleep } : {}) }) : null;
    // 候補のコードは 1 人だけで試してから（候補どうしは同時に）
    await run(jobs.filter(j => j.status === "CANDIDATE").map(j => j.targets[0]));
    const rest = [];
    for (const j of jobs) {
      if (j.status === "CANDIDATE") {
        if ((await codeStatus(db, j.code)) !== "ACTIVE") continue;
        rest.push(j.targets.slice(1));
      } else rest.push(j.targets);
    }
    // 交互に並べる（A1, B1, C1, A2, B2, …）
    const mixed = [];
    for (let i = 0; rest.some(t => i < t.length); i++) for (const t of rest) if (i < t.length) mixed.push(t[i]);
    await run(mixed);
  } finally {
    if (browserP) try { await (await browserP).close(); } catch {}
    await releaseLock(db, nowSec());
  }
  if (summary.processed) console.log("gift_distribution", JSON.stringify(summary));
  return summary;
}

// 管理画面用：コードごとの配布の結果（件数）とスイッチの状態。
export async function loadDistributionSummary(db) {
  const [on, rows] = await Promise.all([
    isAutoRedeemOn(db),
    db.prepare("SELECT r.code, r.status, COUNT(*) AS n FROM gift_redemptions r JOIN gift_codes c ON c.code = r.code WHERE c.first_seen_at > ? GROUP BY r.code, r.status").bind(Math.floor(Date.now() / 1000) - 60 * 86400).all().then(x => x.results || []).catch(() => [])
  ]);
  const byCode = {};
  for (const r of rows) (byCode[r.code] = byCode[r.code] || {})[r.status] = Number(r.n);
  const last = await db.prepare(`SELECT cursor, updated_at FROM ${STATE} WHERE source = 'distribution_last'`).first().catch(() => null);
  let lastRun = null;
  try { if (last?.cursor) lastRun = { at: Number(last.updated_at), ...JSON.parse(last.cursor) }; } catch {}
  return { on, byCode, lastRun, history: await loadRedemptionHistory(db) };
}

// 配った履歴（新しい順）。名前は保存済みのプレイヤーデータから（無ければ ID だけ）。
export async function loadRedemptionHistory(db, limit = 100) {
  const { results = [] } = await db.prepare(
    "SELECT r.code, r.governor_id, r.kingdom_id, r.status, r.err_code, r.msg, r.attempts, r.requested_by, r.updated_at, p.nick_name FROM gift_redemptions r LEFT JOIN players p ON p.governor_id = r.governor_id ORDER BY r.updated_at DESC LIMIT ?"
  ).bind(limit).all().catch(() => ({ results: [] }));
  return results;
}
