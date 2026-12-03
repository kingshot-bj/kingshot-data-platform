import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { classifyGiftResult, openGiftPage, redeemOnPage, runRedeemBatch, recordRedemption, updateCodeStatusFromResult, testRedeemOne } from "../src/gift-redeem.js";

test("公式の返事の分類（確認済みの番号と、文言での判定）", () => {
  assert.equal(classifyGiftResult({ code: 1, err_code: 40014, msg: "CDK NOT FOUND." }), "CODE_INVALID");
  assert.equal(classifyGiftResult({ code: 1, err_code: 40020, msg: "USER INFO ERROR." }), "USER_ERROR");
  assert.equal(classifyGiftResult({ code: 0, msg: "SUCCESS" }), "SUCCESS");
  assert.equal(classifyGiftResult({ code: 1, err_code: 40008, msg: "RECEIVED." }), "ALREADY");
  assert.equal(classifyGiftResult({ code: 1, err_code: 40007, msg: "TIME ERROR." }), "CODE_EXPIRED");
  assert.equal(classifyGiftResult({ code: 1, err_code: 40004, msg: "TIMEOUT RETRY." }), "BUSY");
  assert.equal(classifyGiftResult({ code: 1, err_code: 49999, msg: "SOMETHING" }), "UNKNOWN");
});

// 公式ページの代わり：入力された値を覚え、ボタンで返事を返す
function fakePage(reply) {
  const fields = {}; const sets = [];
  return {
    fields, sets, closed: false,
    async $eval(sel, fn, v) { fields[sel] = v; sets.push(sel); },
    async click() {},
    async evaluate() {},
    async close() { this.closed = true; },
    async waitForResponse(pred) {
      const body = reply(fields); // 1回の送信につき1回だけ返事を作る
      const res = { url: () => "https://kingshot-giftcode.centurygame.com/api/gift_code", request: () => ({ method: () => "POST" }), status: () => 200, json: async () => body };
      if (!pred(res)) throw new Error("predicate");
      if (body === "HANG") throw new Error("Timeout");
      return res;
    }
  };
}
const ID = 'input[placeholder="プレイヤーID"]', KID = 'input[placeholder="王国"]', CODE = 'input[placeholder*="交換コード"]';

test("1人ぶん：王国とコードは変わった時だけ入れ直し、IDは毎回入れる。返事の JSON で判定する", async () => {
  const page = fakePage(f => f[ID] === "1" ? { code: 1, err_code: 40020, msg: "USER INFO ERROR." } : { code: 0, msg: "SUCCESS" });
  const a = await redeemOnPage(page, { fid: "222916605", kid: "1524", code: "ABC123" });
  assert.equal(a.status, "SUCCESS");
  assert.deepEqual(page.sets, [KID, CODE, ID]);
  await redeemOnPage(page, { fid: "1", kid: "1524", code: "ABC123" });
  assert.deepEqual(page.sets.slice(3), [ID], "同じ王国・コードは入れ直さない");
  await redeemOnPage(page, { fid: "2", kid: "1530", code: "ABC123" });
  assert.deepEqual(page.sets.slice(4), [KID, ID]);
  const t = await redeemOnPage(fakePage(() => "HANG"), { fid: "3", kid: "1", code: "X1" });
  assert.equal(t.status, "TIMEOUT"); assert.equal(t.reopen, true);
});

test("まとめて交換：間隔を空けて送る。混雑が出たら間隔を倍にして後でやり直す（最大3回）", async () => {
  let clock = 0; const starts = []; let busyLeft = 2;
  const opened = [];
  const openPage = async () => { const p = fakePage(f => { starts.push([clock, f[ID]]); if (f[ID] === "200" && busyLeft-- > 0) return { code: 1, err_code: 40004, msg: "TIMEOUT RETRY." }; return { code: 0, msg: "SUCCESS" }; }); opened.push(p); return p; };
  const results = [];
  const items = ["100", "200", "300", "400"].map(fid => ({ fid, kid: "1524", code: "ABC123" }));
  const stats = await runRedeemBatch({ openPage, items, options: { concurrency: 2, minIntervalMs: 200 }, onResult: async (it, r) => results.push([it.fid, r.status, it.attempts]), now: () => clock, sleep: async ms => { clock += ms; } });
  assert.deepEqual(results.map(r => r[0]).sort(), ["100", "200", "300", "400"]);
  assert.deepEqual(results.find(r => r[0] === "200"), ["200", "SUCCESS", 3], "2回混雑→3回目で成功");
  assert.equal(stats.retried, 2);
  assert.ok(stats.maxIntervalMs >= 800, "混雑で間隔が倍・倍");
  // 送り始めの間隔（1枚のページで確かめる：偽の時計が正確になる）
  let c1 = 0; const t1 = [];
  await runRedeemBatch({ openPage: async () => fakePage(() => { t1.push(c1); return { code: 0, msg: "SUCCESS" }; }), items: ["1", "2", "3", "4"].map(fid => ({ fid, kid: "1524", code: "ABC123" })), options: { concurrency: 1, minIntervalMs: 200 }, now: () => c1, sleep: async ms => { c1 += ms; } });
  assert.deepEqual(t1.slice(1).map((t, i) => t - t1[i]), [200, 200, 200], "送り始めは200ms（1秒に5件）ずつあける");
  assert.ok(opened.every(p => p.closed), "終わったらページを閉じる");
  // 混雑が続くと3回で打ち切り
  const always = await runRedeemBatch({ openPage: async () => fakePage(() => ({ code: 1, msg: "TIMEOUT RETRY." })), items: [{ fid: "9", kid: "1", code: "Z9Z9" }], options: { concurrency: 1 }, onResult: async (it, r) => results.push(["9", r.status, it.attempts]), now: () => clock, sleep: async ms => { clock += ms; } });
  assert.deepEqual(results.at(-1), ["9", "BUSY", 3]);
  assert.equal(always.retried, 2);
});

function fakeDb() {
  const runs = [];
  const stmt = sql => { let a; const s = { bind: (...x) => { a = x; return s; }, run: async () => { runs.push([sql, a]); return { meta: { changes: 1 } }; } }; return s; };
  return { runs, prepare: stmt };
}

test("記録とコードの状態：成功→ACTIVE、存在しない→INVALID、期限切れ→EXPIRED、ID誤りは変えない", async () => {
  const db = fakeDb();
  await recordRedemption(db, { code: "ABC123", fid: "222916605", kid: "1524" }, { status: "SUCCESS", errCode: "0", msg: "SUCCESS" }, 1, 100);
  assert.match(db.runs[0][0], /INSERT INTO gift_redemptions[\s\S]*ON CONFLICT\(code, governor_id\)/);
  assert.deepEqual(db.runs[0][1], ["ABC123", "222916605", 1524, "SUCCESS", "0", "SUCCESS", 1, "self", 100]);
  await updateCodeStatusFromResult(db, "ABC123", "SUCCESS", 100);
  assert.match(db.runs[1][0], /SET status = 'ACTIVE'/);
  await updateCodeStatusFromResult(db, "ABC123", "CODE_INVALID", 100);
  assert.match(db.runs[2][0], /SET status = 'INVALID'/);
  await updateCodeStatusFromResult(db, "ABC123", "CODE_EXPIRED", 100);
  assert.match(db.runs[3][0], /SET status = 'EXPIRED'/);
  assert.equal(await updateCodeStatusFromResult(db, "ABC123", "USER_ERROR", 100), null);
});

test("試しに交換（1人ぶん）：ブラウザを開いて交換し、記録して閉じる", async () => {
  const db = fakeDb(); let closed = false;
  const page = fakePage(() => ({ code: 1, err_code: 40014, msg: "CDK NOT FOUND." }));
  page.goto = async () => {}; page.waitForSelector = async () => {};
  const r = await testRedeemOne({ DB: db }, { code: "NOPE99", fid: "222916605", kid: "1524" }, { launch: async () => ({ newPage: async () => page, close: async () => { closed = true; } }) });
  assert.equal(r.status, "CODE_INVALID");
  assert.ok(closed);
  assert.ok(db.runs.some(([sql]) => /SET status = 'INVALID'/.test(sql)));
});

test("つなぎ：Browser Run・依存パッケージ・ワークフロー・migration・管理 API", () => {
  assert.match(readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8"), /"browser": \{ "binding": "BROWSER" \}/);
  assert.equal(JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).dependencies["@cloudflare/puppeteer"], "2.0.1");
  for (const wf of ["pr-preview.yml", "hero-icon-validation.yml"]) assert.match(readFileSync(new URL(`../.github/workflows/${wf}`, import.meta.url), "utf8"), /npm ci --no-audit --no-fund/, wf);
  assert.match(readFileSync(new URL("../migrations/0076_gift_redemptions.sql", import.meta.url), "utf8"), /PRIMARY KEY \(code, governor_id\)/);
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const api = index.slice(index.indexOf('if (url.pathname === "/api/admin/gift-codes")'));
  assert.ok(api.indexOf("requireAdmin") < api.indexOf('payload.action === "test-redeem"'));
  assert.ok(api.indexOf("isSameOriginRequest") < api.indexOf('payload.action === "test-redeem"'));
});

test("英語の表示で開いても交換できる。開く前にブラウザの言語を日本語にする（2026-12-03 の自動配布の停止）", async () => {
  // 英語のページ：日本語の表示名の欄はない
  const en = fakePage(f => ({ code: 0, msg: "SUCCESS", got: [f['input[placeholder="Player ID"]'], f['input[placeholder="Kingdom"]'], f['input[placeholder*="Gift Code"]']] }));
  const ja$eval = en.$eval;
  en.$eval = async (sel, fn, v) => { if (/プレイヤーID|王国|交換コード/.test(sel)) throw new Error(`failed to find element matching selector "${sel}"`); return ja$eval(sel, fn, v); };
  const r = await redeemOnPage(en, { fid: "222916605", kid: "1524", code: "ABC123" });
  assert.equal(r.status, "SUCCESS");
  assert.deepEqual(en.fields, { 'input[placeholder="Kingdom"]': "1524", 'input[placeholder*="Gift Code"]': "ABC123", 'input[placeholder="Player ID"]': "222916605" });
  // 開くとき：goto より前に言語を日本語にする
  const order = [];
  const browser = { async newPage() { return {
    async evaluateOnNewDocument() { order.push("lang"); }, async setExtraHTTPHeaders(h) { order.push("header:" + h["Accept-Language"]); },
    async goto() { order.push("goto"); }, async waitForSelector() {}
  }; } };
  await openGiftPage(browser);
  assert.deepEqual(order, ["lang", "header:ja-JP,ja;q=0.9", "goto"]);
});
