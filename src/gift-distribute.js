// ギフトコードの自動配布（Issue #451 の3つ目・2026-12-03）。
// ・領主IDを登録している人（user_player_links の ACTIVE・MAIN も SUB も）全員に、使えるコードを公式の交換センターで交換する。
//   主人の決定：登録者には無条件で配布する（本人の申し込みは不要）。
// ・管理画面のスイッチがオンのときだけ動く（最初はオフ。主人が「試しに交換」で確かめてからオンにする）。
// ・5分ごとの cron で、1回あたり時間の上限（budgetMs）まで。終わらなかった分は次の回に続ける。同時に2つ動かない（ロック）。
// ・まだ本物と確かめていない候補のコードは、まず1人だけで試す。「存在しない」「期限切れ」ならそこで止める。
// ・同じコード・同じIDは1回だけ。成功・交換済み・ID誤り・コードが使えないは終わり。混雑・時間切れは3回まで。
import { runRedeemBatch, recordRedemption, updateCodeStatusFromResult, openGiftPage, launchGiftBrowser, DEFAULT_REDEEM_OPTIONS } from "./gift-redeem.js";

const STATE = "gift_code_feed_state";
const STOP_CODE = new Set(["CODE_INVALID", "CODE_EXPIRED"]);
export const DISTRIBUTION_DEFAULTS = Object.freeze({ budgetMs: 120000, maxPerRun: 500, lockSeconds: 600, maxAttempts: 3 });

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

// 配る相手：登録者のうち、このコードがまだ終わっていない人。王国は EagleEye の最新（players.kid）を優先。
export async function loadDistributionTargets(db, code, limit, maxAttempts = DISTRIBUTION_DEFAULTS.maxAttempts) {
  const { results = [] } = await db.prepare(
    "SELECT l.governor_id AS fid, COALESCE(p.kid, l.kingdom_id) AS kid FROM user_player_links l LEFT JOIN players p ON p.governor_id = l.governor_id " +
    "WHERE l.status = 'ACTIVE' AND COALESCE(p.kid, l.kingdom_id) IS NOT NULL AND NOT EXISTS (SELECT 1 FROM gift_redemptions r WHERE r.code = ? AND r.governor_id = l.governor_id " +
    "AND (r.status NOT IN ('BUSY', 'TIMEOUT', 'PENDING', 'UNKNOWN') OR r.attempts >= ?)) GROUP BY l.governor_id ORDER BY MIN(l.created_at) LIMIT ?"
  ).bind(code, maxAttempts, limit).all();
  return results.map(r => ({ fid: String(r.fid), kid: String(r.kid), code, requestedBy: "self" }));
}

async function liveCodes(db, now) {
  const { results = [] } = await db.prepare("SELECT code, status FROM gift_codes WHERE status IN ('CANDIDATE', 'ACTIVE') AND (expires_at IS NULL OR expires_at > ?) ORDER BY first_seen_at ASC LIMIT 10").bind(now).all();
  return results;
}
async function codeStatus(db, code) {
  return (await db.prepare("SELECT status FROM gift_codes WHERE code = ?").bind(code).first())?.status || null;
}

// cron（5分ごと）から呼ぶ。
export async function runGiftDistribution(env, { now = () => Date.now(), launch = launchGiftBrowser, options = {}, budgetMs = DISTRIBUTION_DEFAULTS.budgetMs, maxPerRun = DISTRIBUTION_DEFAULTS.maxPerRun, sleep } = {}) {
  const db = env?.DB;
  if (!db || !env?.BROWSER && launch === launchGiftBrowser) return { skipped: "NOT_CONFIGURED" };
  if (!(await isAutoRedeemOn(db))) return { skipped: "OFF" };
  const nowSec = () => Math.floor(now() / 1000);
  const codes = await liveCodes(db, nowSec());
  if (!codes.length) return { skipped: "NO_CODES" };
  if (!(await takeLock(db, nowSec(), DISTRIBUTION_DEFAULTS.lockSeconds))) return { skipped: "LOCKED" };
  const started = now(); const summary = { codes: {}, processed: 0 };
  let browser = null;
  try {
    for (const { code, status } of codes) {
      if (now() - started > budgetMs || summary.processed >= maxPerRun) break;
      let targets = await loadDistributionTargets(db, code, maxPerRun - summary.processed);
      if (!targets.length) continue;
      browser = browser || await launch(env);
      const counts = summary.codes[code] = {};
      let stopCode = false;
      const onResult = async (item, r) => {
        summary.processed++;
        counts[r.status] = (counts[r.status] || 0) + 1;
        await recordRedemption(db, item, r, item.attempts, nowSec());
        await updateCodeStatusFromResult(db, code, r.status, nowSec());
        if (STOP_CODE.has(r.status)) stopCode = true;
      };
      const run = items => runRedeemBatch({ openPage: () => openGiftPage(browser), items, options: { ...DEFAULT_REDEEM_OPTIONS, ...options }, onResult, shouldStop: () => stopCode || now() - started > budgetMs, now, ...(sleep ? { sleep } : {}) });
      // 候補のコードは1人だけで試してから
      if (status === "CANDIDATE") {
        await run(targets.slice(0, 1));
        if ((await codeStatus(db, code)) !== "ACTIVE") continue;
        targets = targets.slice(1);
      }
      if (targets.length) await run(targets);
    }
  } finally {
    if (browser) try { await browser.close(); } catch {}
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
  return { on, byCode };
}
