// ギフトコードの交換（Issue #451 の2つ目・2026-12-03）。
// ・公式の交換センター（https://ks-giftcode.centurygame.com/）を Cloudflare Browser Run で開き、人と同じように入力して「交換確認」を押す。
//   リクエストの署名はページ自身が付けるので、こちらでは作らない（読めないように加工されたコードは解析しない）。
// ・1ページを開いたまま、コードと王国は入れたまま、プレイヤーIDだけ入れ替えて続けて送る（1人あたり約1秒・2026-12-03 の計測）。
// ・結果はページの文字ではなく、/api/gift_code の返事の JSON（code・err_code・msg）で決める。
//   ページには最初から「交換成功後、報酬は…」の説明文があり、文字で判定すると必ず「成功」になってしまうため。
// ・混雑・時間切れが出たら送る間隔を倍にして、その人は後でやり直す（最大3回）。普段の間隔は1秒に5件ぶん。
export const OFFICIAL_GIFT_SITE = "https://ks-giftcode.centurygame.com/";
const API_RE = /\/api\/gift_code(?:\?|$)/;
const SEL = { id: 'input[placeholder="プレイヤーID"]', kid: 'input[placeholder="王国"]', code: 'input[placeholder*="交換コード"]', button: ".exchange_btn" };
// 公式ページはブラウザの言語で表示が変わる（英語：Player ID・Kingdom・Enter Gift Code）。
// 5分ごとの自動配布は Cloudflare の海外の拠点で英語のブラウザとして開くことがあり、「王国」の欄が見つからず止まっていた（2026-12-03 22:20）。
// → 開く前にブラウザの言語を日本語にする。それでも英語なら英語の表示名で探す。
const SEL_EN = { id: 'input[placeholder="Player ID"]', kid: 'input[placeholder="Kingdom"]', code: 'input[placeholder*="Gift Code"]' };
const CLOSE_TEXTS = ["決定", "Confirm", "OK"];

export const DEFAULT_REDEEM_OPTIONS = Object.freeze({ concurrency: 4, minIntervalMs: 200, maxIntervalMs: 8000, maxAttempts: 3, responseTimeoutMs: 15000 });

// 公式の返事 → EagleEye の状態。確認済み：40014「CDK NOT FOUND.」、40020「USER INFO ERROR.」（2026-12-03）。
// ほかは文言で判定し、分からない番号は UNKNOWN として番号と文言を残す（最初の本番の配布で表に足す）。
export function classifyGiftResult(body) {
  const err = body?.err_code != null ? String(body.err_code) : "";
  const msg = String(body?.msg || "").toUpperCase();
  if (err === "40014" || /CDK NOT FOUND/.test(msg)) return "CODE_INVALID";
  if (err === "40020" || /USER INFO ERROR|ROLE NOT EXIST|USER NOT EXIST/.test(msg)) return "USER_ERROR";
  if (/RECEIVED|ALREADY|SAME TYPE EXCHANGE/.test(msg)) return "ALREADY";
  if (/TIME ERROR|EXPIRED|USED|USAGE LIMIT|CLAIM LIMIT/.test(msg)) return "CODE_EXPIRED";
  if (/TIMEOUT|BUSY|FREQUENT|TOO MANY|RETRY|LATER/.test(msg)) return "BUSY";
  if (Number(body?.code) === 0 || /SUCCESS/.test(msg)) return "SUCCESS";
  return "UNKNOWN";
}
const RETRYABLE = new Set(["BUSY", "TIMEOUT"]);

// 公式ページを開く。
export async function openGiftPage(browser, { timeoutMs = 30000 } = {}) {
  const page = await browser.newPage();
  if (typeof page.evaluateOnNewDocument === "function") {
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, "language", { get: () => "ja-JP" });
      Object.defineProperty(navigator, "languages", { get: () => ["ja-JP", "ja"] });
    }).catch(() => {});
  }
  if (typeof page.setExtraHTTPHeaders === "function") await page.setExtraHTTPHeaders({ "Accept-Language": "ja-JP,ja;q=0.9" }).catch(() => {});
  await page.goto(OFFICIAL_GIFT_SITE, { waitUntil: "load", timeout: timeoutMs });
  await page.waitForSelector(SEL.button, { timeout: timeoutMs });
  page.__ee = { kid: null, code: null };
  return page;
}

async function setField(page, key, value) {
  try { await fillField(page, SEL[key], value); } catch (error) {
    if (!SEL_EN[key]) throw error;
    await fillField(page, SEL_EN[key], value); // 英語の表示で開いたとき
  }
}
async function fillField(page, selector, value) {
  await page.$eval(selector, (el, v) => {
    el.focus(); el.value = v;
    for (const t of ["input", "change", "blur"]) el.dispatchEvent(new Event(t, { bubbles: true }));
  }, String(value));
}

// 開いたページで1人ぶん交換する。王国とコードは前と同じなら入れ直さない。
export async function redeemOnPage(page, { fid, kid, code }, { responseTimeoutMs = DEFAULT_REDEEM_OPTIONS.responseTimeoutMs } = {}) {
  const state = page.__ee || (page.__ee = { kid: null, code: null });
  if (state.kid !== String(kid)) { await setField(page, "kid", kid); state.kid = String(kid); }
  if (state.code !== code) { await setField(page, "code", code); state.code = code; }
  await setField(page, "id", fid);
  const started = Date.now();
  try {
    const [res] = await Promise.all([
      page.waitForResponse(r => API_RE.test(r.url()) && r.request().method() === "POST", { timeout: responseTimeoutMs }),
      page.click(SEL.button)
    ]);
    const body = await res.json().catch(() => null);
    // 結果のダイアログを閉じる（「決定」）
    await page.evaluate(texts => { for (const el of document.querySelectorAll(".modal_content *")) if (texts.includes(el.textContent.trim())) { el.click(); break; } }, CLOSE_TEXTS).catch(() => {});
    if (!body) return { status: res.status() >= 500 ? "BUSY" : "UNKNOWN", errCode: `HTTP ${res.status()}`, msg: "", ms: Date.now() - started };
    return { status: classifyGiftResult(body), errCode: body.err_code != null ? String(body.err_code) : String(body.code ?? ""), msg: String(body.msg || "").slice(0, 120), ms: Date.now() - started };
  } catch (error) {
    // 返事が来ない：ページが固まった可能性があるので開き直してもらう
    state.kid = state.code = null;
    return { status: "TIMEOUT", errCode: "TIMEOUT", msg: String(error?.message || error).slice(0, 120), ms: Date.now() - started, reopen: true };
  }
}

// 何人ぶんかを、ページを concurrency 枚開いて続けて交換する。送り始めの間隔は全体で minIntervalMs 以上。
// 混雑・時間切れが出たら間隔を倍に（maxIntervalMs まで）して後でやり直す。普通の返事が20回続いたら間隔を半分に戻す。
export async function runRedeemBatch({ openPage, items, options = {}, onResult = async () => {}, shouldStop = () => false, skip = () => false, now = () => Date.now(), sleep = ms => new Promise(r => setTimeout(r, ms)) }) {
  const o = { ...DEFAULT_REDEEM_OPTIONS, ...options };
  const queue = items.map(x => ({ ...x, attempts: 0 }));
  let interval = o.minIntervalMs, nextAt = 0, calm = 0;
  const stats = { done: 0, retried: 0, maxIntervalMs: interval, left: 0 };
  const take = async () => {
    const wait = Math.max(0, nextAt - now());
    nextAt = Math.max(now(), nextAt) + interval;
    if (wait) await sleep(wait);
  };
  const worker = async () => {
    let page = null;
    while (queue.length && !shouldStop()) {
      const item = queue.shift();
      if (skip(item)) continue; // そのコードは止まった（存在しない・期限切れ）
      if (!page) page = await openPage();
      await take();
      item.attempts++;
      const r = await redeemOnPage(page, item, o);
      if (r.reopen) { try { await page.close(); } catch {} page = null; }
      if (RETRYABLE.has(r.status)) {
        interval = Math.min(o.maxIntervalMs, interval * 2); calm = 0; stats.maxIntervalMs = Math.max(stats.maxIntervalMs, interval);
        if (item.attempts < o.maxAttempts) { queue.push(item); stats.retried++; continue; }
      } else if (++calm >= 20 && interval > o.minIntervalMs) { interval = Math.max(o.minIntervalMs, Math.floor(interval / 2)); calm = 0; }
      stats.done++;
      await onResult(item, r);
    }
    if (page) try { await page.close(); } catch {}
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(o.concurrency, items.length)) }, worker));
  stats.left = queue.length;
  return stats;
}

// ---- 記録 ----
export async function recordRedemption(db, { code, fid, kid, requestedBy = "self" }, r, attempts, now = Math.floor(Date.now() / 1000)) {
  await db.prepare(
    "INSERT INTO gift_redemptions (code, governor_id, kingdom_id, status, err_code, msg, attempts, requested_by, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) " +
    "ON CONFLICT(code, governor_id) DO UPDATE SET kingdom_id = excluded.kingdom_id, status = excluded.status, err_code = excluded.err_code, msg = excluded.msg, attempts = gift_redemptions.attempts + excluded.attempts, updated_at = excluded.updated_at"
  ).bind(code, String(fid), Number(kid) || null, r.status, r.errCode || null, r.msg || null, attempts, requestedBy, now).run();
}

// 公式の返事でコードの状態を決める：成功・交換済み→ACTIVE（本物）、存在しない→INVALID、期限切れ→EXPIRED。
export async function updateCodeStatusFromResult(db, code, status, now = Math.floor(Date.now() / 1000)) {
  if (status === "SUCCESS" || status === "ALREADY") return db.prepare("UPDATE gift_codes SET status = 'ACTIVE', verified_at = COALESCE(verified_at, ?), updated_at = ? WHERE code = ? AND status IN ('CANDIDATE', 'ACTIVE')").bind(now, now, code).run();
  if (status === "CODE_INVALID") return db.prepare("UPDATE gift_codes SET status = 'INVALID', updated_at = ? WHERE code = ? AND status IN ('CANDIDATE', 'ACTIVE')").bind(now, code).run();
  if (status === "CODE_EXPIRED") return db.prepare("UPDATE gift_codes SET status = 'EXPIRED', updated_at = ? WHERE code = ? AND status IN ('CANDIDATE', 'ACTIVE')").bind(now, code).run();
  return null;
}

// Browser Run でブラウザを開く（@cloudflare/puppeteer はこの時だけ読み込む。テストでは使わない）。
export async function launchGiftBrowser(env) {
  if (!env?.BROWSER) throw new Error("BROWSER_NOT_CONFIGURED");
  const { default: puppeteer } = await import("@cloudflare/puppeteer");
  return puppeteer.launch(env.BROWSER);
}

// 管理画面の「試しに交換」：1人ぶんだけ交換して結果を記録する（主人のアカウントで成功の番号を確かめるため）。
export async function testRedeemOne(env, { code, fid, kid, requestedBy = "admin-test" }, { launch = launchGiftBrowser } = {}) {
  const browser = await launch(env);
  try {
    const page = await openGiftPage(browser);
    const r = await redeemOnPage(page, { fid, kid, code });
    await recordRedemption(env.DB, { code, fid, kid, requestedBy }, r, 1);
    await updateCodeStatusFromResult(env.DB, code, r.status);
    return r;
  } finally {
    try { await browser.close(); } catch {}
  }
}
