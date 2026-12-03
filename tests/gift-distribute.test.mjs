// ギフトコードの自動配布（Issue #451 の3つ目）。本物の SQLite に migration 0075・0076 を当てて確かめる。
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { runGiftDistribution, setAutoRedeem, isAutoRedeemOn, loadDistributionTargets, loadDistributionSummary } from "../src/gift-distribute.js";
import { renderAdminGiftCodesPage, describeLastRun } from "../src/gift-codes.js";

function d1() {
  const raw = new DatabaseSync(":memory:");
  raw.exec("CREATE TABLE players (governor_id TEXT PRIMARY KEY, kid INTEGER, nick_name TEXT)");
  raw.exec("CREATE TABLE user_player_links (link_id TEXT PRIMARY KEY, user_id TEXT, governor_id TEXT, kingdom_id INTEGER, account_type TEXT, status TEXT, created_at INTEGER)");
  raw.exec("CREATE TABLE users (user_id TEXT PRIMARY KEY, role TEXT, status TEXT)");
  for (const f of ["0075_gift_codes.sql", "0076_gift_redemptions.sql", "0077_gift_alliance_targets.sql"]) raw.exec(readFileSync(new URL(`../migrations/${f}`, import.meta.url), "utf8"));
  const prepare = sql => { let a = []; const st = {
    bind: (...x) => { a = x; return st; },
    all: async () => ({ results: raw.prepare(sql).all(...a) }),
    first: async () => raw.prepare(sql).get(...a) ?? null,
    run: async () => { const r = raw.prepare(sql).run(...a); return { meta: { changes: Number(r.changes) } }; }
  }; return st; };
  return { raw, prepare };
}
const T0 = 1796400000;
function seed(db, n = 5) {
  for (let i = 1; i <= n; i++) {
    db.raw.prepare("INSERT INTO user_player_links VALUES (?, ?, ?, 1524, 'MAIN', 'ACTIVE', ?)").run("l" + i, "u" + i, String(222000000 + i), i);
    db.raw.prepare("INSERT INTO users VALUES (?, ?, 'ACTIVE')").run("u" + i, ["ADVANCED", "VIP", "ADMIN", "OWNER", "ADVANCED"][(i - 1) % 5]);
  }
  // BASIC の会員と、止められた会員には配らない
  db.raw.prepare("INSERT INTO user_player_links VALUES ('lb', 'ub', '777', 1524, 'MAIN', 'ACTIVE', 100)").run();
  db.raw.prepare("INSERT INTO users VALUES ('ub', 'BASIC', 'ACTIVE')").run();
  db.raw.prepare("INSERT INTO user_player_links VALUES ('ld', 'ud', '778', 1524, 'MAIN', 'ACTIVE', 101)").run();
  db.raw.prepare("INSERT INTO users VALUES ('ud', 'ADVANCED', 'DISABLED')").run();
  db.raw.prepare("INSERT INTO players (governor_id, kid, nick_name) VALUES (?, 1530, 'たろう')").run(String(222000002)); // 移籍した人：最新の王国を使う
  db.raw.prepare("INSERT INTO user_player_links VALUES ('lx', 'ux', '999', 1524, 'MAIN', 'DISABLED', 0)").run();
}
function addCode(db, code, status = "CANDIDATE", expires = null) {
  db.raw.prepare("INSERT INTO gift_codes (code, status, sources, first_seen_at, last_listed_at, expires_at, updated_at) VALUES (?, ?, 'discord', ?, ?, ?, ?)").run(code, status, T0, T0, expires, T0);
}
// 公式ページの代わり：reply(fid, kid, code) で返事を決める
function fakeLaunch(reply, log = []) {
  return async () => ({
    closed: false,
    async newPage() {
      const f = {};
      return {
        async goto() {}, async waitForSelector() {}, async click() {}, async evaluate() {}, async close() {},
        async $eval(sel, fn, v) { f[sel] = v; },
        async waitForResponse(pred) {
          const fid = f['input[placeholder="プレイヤーID"]'], kid = f['input[placeholder="王国"]'], code = f['input[placeholder*="交換コード"]'];
          log.push([fid, kid, code]);
          const body = reply(fid, kid, code);
          const res = { url: () => "https://kingshot-giftcode.centurygame.com/api/gift_code", request: () => ({ method: () => "POST" }), status: () => 200, json: async () => body };
          if (!pred(res)) throw new Error("pred"); return res;
        }
      };
    },
    async close() { this.closed = true; }
  });
}
const fast = { now: (() => { let t = T0 * 1000; return () => (t += 1); })(), sleep: async () => {}, options: { minIntervalMs: 0 } };

test("スイッチがオフなら何もしない。オン・オフは保存される", async () => {
  const db = d1(); seed(db); addCode(db, "ABC123");
  let launched = 0;
  assert.equal((await runGiftDistribution({ DB: db }, { ...fast, launch: async () => { launched++; } })).skipped, "OFF");
  assert.equal(launched, 0);
  await setAutoRedeem(db, true, T0); assert.equal(await isAutoRedeemOn(db), true);
  await setAutoRedeem(db, false, T0); assert.equal(await isAutoRedeemOn(db), false);
});

test("配る相手：ADVANCED 以上の登録者（BASIC・止められた会員は除く）・最新の王国・終わった人は除く", async () => {
  const db = d1(); seed(db); addCode(db, "ABC123");
  db.raw.prepare("INSERT INTO gift_redemptions (code, governor_id, kingdom_id, status, attempts, updated_at) VALUES ('ABC123', '222000003', 1524, 'SUCCESS', 1, 1)").run();
  db.raw.prepare("INSERT INTO gift_redemptions (code, governor_id, kingdom_id, status, attempts, updated_at) VALUES ('ABC123', '222000004', 1524, 'BUSY', 1, 1)").run();
  db.raw.prepare("INSERT INTO gift_redemptions (code, governor_id, kingdom_id, status, attempts, updated_at) VALUES ('ABC123', '222000005', 1524, 'TIMEOUT', 3, 1)").run();
  const t = await loadDistributionTargets(db, "ABC123", 100, 3, 100);
  assert.deepEqual(t.map(x => [x.fid, x.kid]), [["222000001", "1524"], ["222000002", "1530"], ["222000004", "1524"]]);
  // 3 回時間切れの人も、1 時間たてばやり直す（ずっと配らないままにしない）。合計 9 回まで
  const later = await loadDistributionTargets(db, "ABC123", 100, 3, 1 + 3600);
  assert.deepEqual(later.map(x => x.fid), ["222000001", "222000002", "222000004", "222000005"]);
  db.raw.prepare("UPDATE gift_redemptions SET attempts = 9 WHERE governor_id = '222000005'").run();
  assert.ok(!(await loadDistributionTargets(db, "ABC123", 100, 3, 99999)).some(x => x.fid === "222000005"));
});

test("候補のコード：1人で試して本物なら全員へ。成功・交換済みを記録し、コードは ACTIVE に", async () => {
  const db = d1(); seed(db); addCode(db, "ABC123"); await setAutoRedeem(db, true, T0);
  const log = [];
  const launch = fakeLaunch((fid) => fid === "222000003" ? { code: 1, err_code: 40008, msg: "RECEIVED." } : { code: 0, msg: "SUCCESS" }, log);
  const r = await runGiftDistribution({ DB: db }, { ...fast, launch });
  assert.equal(r.processed, 5);
  assert.deepEqual(r.codes.ABC123, { SUCCESS: 4, ALREADY: 1 });
  assert.equal(db.raw.prepare("SELECT status FROM gift_codes WHERE code = 'ABC123'").get().status, "ACTIVE");
  assert.deepEqual(log[0], ["222000001", "1524", "ABC123"], "最初に1人だけ");
  assert.ok(log.some(x => x[0] === "222000002" && x[1] === "1530"), "移籍した人は最新の王国で");
  // 2回目は配る相手がいない
  const again = await runGiftDistribution({ DB: db }, { ...fast, launch: async () => { throw new Error("開かない"); } });
  assert.equal(again.processed, 0);
  const sum = await loadDistributionSummary(db);
  assert.equal(sum.on, true);
  assert.deepEqual(sum.byCode.ABC123, { SUCCESS: 4, ALREADY: 1 });
  assert.match(renderAdminGiftCodesPage([{ code: "ABC123", status: "ACTIVE", sources: "discord", first_seen_at: T0 }], sum), /成功 4・交換済み 1|交換済み 1・成功 4/);
});

test("候補のコードが「存在しない」なら1人で止め、ほかの人には送らない", async () => {
  const db = d1(); seed(db); addCode(db, "NOPE99"); await setAutoRedeem(db, true, T0);
  const log = [];
  const r = await runGiftDistribution({ DB: db }, { ...fast, launch: fakeLaunch(() => ({ code: 1, err_code: 40014, msg: "CDK NOT FOUND." }), log) });
  assert.equal(log.length, 1);
  assert.equal(r.processed, 1);
  assert.equal(db.raw.prepare("SELECT status FROM gift_codes WHERE code = 'NOPE99'").get().status, "INVALID");
});

test("本物と分かっているコードでも、途中で期限切れが返ったら止める", async () => {
  const db = d1(); seed(db); addCode(db, "OLD777", "ACTIVE"); await setAutoRedeem(db, true, T0);
  const log = [];
  let n = 0;
  await runGiftDistribution({ DB: db }, { ...fast, options: { minIntervalMs: 0, concurrency: 1 }, launch: fakeLaunch(() => (++n >= 2 ? { code: 1, err_code: 40007, msg: "TIME ERROR." } : { code: 0, msg: "SUCCESS" }), log) });
  assert.equal(log.length, 2);
  assert.equal(db.raw.prepare("SELECT status FROM gift_codes WHERE code = 'OLD777'").get().status, "EXPIRED");
});

test("ロック：動いている回があれば重ねない。古いロックは取り直す。終わったら外す", async () => {
  const db = d1(); seed(db, 1); addCode(db, "ABC123", "ACTIVE"); await setAutoRedeem(db, true, T0);
  const nowMs = T0 * 1000;
  db.raw.prepare("INSERT INTO gift_code_feed_state (source, cursor, updated_at) VALUES ('distribution_lock', 'locked', ?)").run(T0 - 60);
  assert.equal((await runGiftDistribution({ DB: db }, { now: () => nowMs, sleep: async () => {}, launch: fakeLaunch(() => ({ code: 0 })) })).skipped, "LOCKED");
  db.raw.prepare("UPDATE gift_code_feed_state SET updated_at = ? WHERE source = 'distribution_lock'").run(T0 - 3600);
  const r = await runGiftDistribution({ DB: db }, { now: () => nowMs, sleep: async () => {}, options: { minIntervalMs: 0 }, launch: fakeLaunch(() => ({ code: 0, msg: "SUCCESS" })) });
  assert.equal(r.processed, 1);
  assert.equal(db.raw.prepare("SELECT cursor FROM gift_code_feed_state WHERE source = 'distribution_lock'").get().cursor, "free");
});

test("時間の上限：超えたら止めて、残りは次の回へ", async () => {
  const db = d1(); seed(db, 5); addCode(db, "ABC123", "ACTIVE"); await setAutoRedeem(db, true, T0);
  let t = T0 * 1000;
  const r = await runGiftDistribution({ DB: db }, { now: () => (t += 400), budgetMs: 1500, sleep: async () => {}, options: { minIntervalMs: 0, concurrency: 1 }, launch: fakeLaunch(() => ({ code: 0, msg: "SUCCESS" })) });
  assert.ok(r.processed < 5 && r.processed >= 1, String(r.processed));
  assert.ok((await loadDistributionTargets(db, "ABC123", 100)).length >= 1, "残りがある");
});

test("つなぎ：cron で裏で動かす・管理の API（オン・オフ）", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /executionContext\.waitUntil\(runGiftDistribution\(env\)/);
  const api = index.slice(index.indexOf('if (url.pathname === "/api/admin/gift-codes")'));
  assert.ok(api.indexOf("requireAdmin") < api.indexOf('payload.action === "auto-on"'));
  assert.match(api, /GIFT_AUTO_REDEEM_/);
  // GET（管理者・オーナーの API）は配布の状態・最後の回・履歴も返す。requireAdmin の後
  assert.ok(api.indexOf("requireAdmin") < api.indexOf("distribution: await loadDistributionSummary(env.DB)"));
});

test("同盟ごとの配布：登録した同盟のメンバー全員（EagleEye を使っていない人も）。登録者と重なる人は1回だけ", async () => {
  const db = d1(); seed(db, 2); addCode(db, "ABC123", "ACTIVE"); await setAutoRedeem(db, true, T0);
  const { setAllianceTarget, listAllianceTargets } = await import("../src/gift-distribute.js");
  assert.equal((await setAllianceTarget(db, { kid: "1524", alliance: "Pen", enabled: true, userId: "owner" }, T0)).ok, true);
  assert.equal((await setAllianceTarget(db, { kid: "x", alliance: "Pen", enabled: true })).error, "INVALID_INPUT");
  assert.deepEqual((await listAllianceTargets(db)).map(a => [a.kid, a.alliance]), [[1524, "Pen"]]);
  const loadRoster = async (env, kid, tag) => ({ ids: kid === 1524 && tag === "Pen" ? ["222000001", "300000001", "300000002"] : [] });
  const log = [];
  const r = await runGiftDistribution({ DB: db }, { ...fast, options: { minIntervalMs: 0, loadRoster }, launch: fakeLaunch(() => ({ code: 0, msg: "SUCCESS" }), log) });
  assert.deepEqual(log.map(x => x[0]).sort(), ["222000001", "222000002", "300000001", "300000002"], "登録者2人＋同盟の未登録2人（222000001 は1回だけ）");
  assert.equal(r.processed, 4);
  assert.equal(db.raw.prepare("SELECT requested_by FROM gift_redemptions WHERE governor_id = '300000001'").get().requested_by, "alliance:1524:Pen");
  // 外したら配らない
  await setAllianceTarget(db, { kid: 1524, alliance: "Pen", enabled: false });
  addCode(db, "NEW456", "ACTIVE");
  const log2 = [];
  await runGiftDistribution({ DB: db }, { ...fast, options: { minIntervalMs: 0, loadRoster }, launch: fakeLaunch(() => ({ code: 0, msg: "SUCCESS" }), log2) });
  assert.deepEqual(log2.map(x => x[0]).sort(), ["222000001", "222000002"]);
});

test("同盟の追加・削除はオーナー・管理者（API で確認）。管理画面は役割に応じて追加の欄を出す", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const api = index.slice(index.indexOf('if (url.pathname === "/api/admin/gift-codes")'));
  assert.ok(api.indexOf("requireAdmin") < api.indexOf('payload.action === "alliance-add"'), "requireAdmin（ADMIN・OWNER）の後");
  const block = api.slice(api.indexOf('payload.action === "alliance-add"'));
  assert.ok(block.indexOf('guard.auth.role !== "OWNER" && guard.auth.role !== "ADMIN"') < block.indexOf("setAllianceTarget("));
  const can = renderAdminGiftCodesPage([], { on: false, byCode: {} }, { canManageAlliances: true, alliances: [{ kid: 1524, alliance: "Pen", enabled: 1 }] });
  assert.match(can, /id="aadd"/); assert.match(can, /data-al="remove"/); assert.match(can, /オーナー・管理者/);
  const cannot = renderAdminGiftCodesPage([], { on: false, byCode: {} }, { canManageAlliances: false, alliances: [{ kid: 1524, alliance: "Pen", enabled: 1 }] });
  assert.doesNotMatch(cannot, /id="aadd"|data-al="remove"/);
  for (const m of can.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => new Function(m[1]));
});

test("最後に動いた回の結果と配布の履歴を管理画面に出す（2026-12-03「配布の結果どこにあるん？」）", async () => {
  const db = d1(); addCode(db, "ABC123"); await setAutoRedeem(db, true, T0);
  // 配る相手がいない
  await runGiftDistribution({ DB: db }, { ...fast, launch: async () => { throw new Error("開かない"); } });
  let sum = await loadDistributionSummary(db);
  assert.deepEqual(sum.lastRun.targets.ABC123, { members: 0, alliances: 0 });
  assert.match(describeLastRun(sum.lastRun), /配る相手がいません/);
  assert.match(renderAdminGiftCodesPage([], sum), /まだ1件も配っていません/);
  // 配った
  seed(db);
  const launch = fakeLaunch(() => ({ code: 0, msg: "SUCCESS" }));
  await runGiftDistribution({ DB: db }, { ...fast, launch });
  sum = await loadDistributionSummary(db);
  assert.match(describeLastRun(sum.lastRun), /5 件交換 — ABC123（成功 5）/);
  assert.equal(sum.history.length, 5);
  const html = renderAdminGiftCodesPage([{ code: "ABC123", status: "ACTIVE", sources: "discord", first_seen_at: T0 }], sum);
  assert.match(html, /配布の履歴/); assert.match(html, /たろう <small>222000002 ・ 王国 1530/);
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => new Function(m[1]));
  assert.match(describeLastRun(sum.lastRun, { anyHistory: true }), /件交換/);
  // 次の回：全員に配り終わっている
  await runGiftDistribution({ DB: db }, { ...fast, launch: async () => { throw new Error("開かない"); } });
  assert.match(describeLastRun((await loadDistributionSummary(db)).lastRun, { anyHistory: true }), /配り終わっています/);
  // エラーも残す
  addCode(db, "NEW999");
  await assert.rejects(runGiftDistribution({ DB: db }, { ...fast, launch: async () => { throw new Error("BROWSER_DOWN"); } }), /BROWSER_DOWN/);
  assert.match(describeLastRun((await loadDistributionSummary(db)).lastRun), /エラーで止まりました（BROWSER_DOWN）/);
  // オフの間は上書きしない
  await setAutoRedeem(db, false, T0);
  await runGiftDistribution({ DB: db }, fast);
  assert.match(describeLastRun((await loadDistributionSummary(db)).lastRun), /BROWSER_DOWN/);
  assert.match(renderAdminGiftCodesPage([], { on: true, byCode: {}, history: [{ code: "X1", governor_id: "1", status: "UNKNOWN", err_code: null, msg: "SIGN ERROR", attempts: 1, updated_at: T0 }] }), /公式の返事：SIGN ERROR/); // 不明の中身が分かるように
  assert.match(describeLastRun(null), /まだ一度も動いていません/);
  assert.match(describeLastRun({ at: T0, error: "x" }), /エラーで止まりました（x）/);
  assert.match(describeLastRun({ at: T0, skipped: "NO_CODES" }), /配れるコードがない/);
});

test("使えるコードは同時に配る（交互に並べる）。ページは 4 枚・間隔は全体で共通（2026-12-03「同時に配っちゃえ」・8 枚では時間切れが出た）", async () => {
  const db = d1(); seed(db); addCode(db, "AAA111", "ACTIVE"); addCode(db, "BBB222", "ACTIVE"); addCode(db, "CCC333", "CANDIDATE");
  await setAutoRedeem(db, true, T0);
  const log = []; let open = 0, maxOpen = 0, launched = 0;
  const inner = fakeLaunch(() => ({ code: 0, msg: "SUCCESS" }), log);
  const launch = async () => { launched++; const b = await inner(); const np = b.newPage.bind(b);
    b.newPage = async () => { const p = await np(); open++; maxOpen = Math.max(maxOpen, open); const c = p.close; p.close = async () => { open--; return c(); }; return p; }; return b; };
  const r = await runGiftDistribution({ DB: db }, { ...fast, launch });
  assert.equal(launched, 1, "ブラウザは1つ");
  assert.deepEqual(Object.keys(r.codes).sort(), ["AAA111", "BBB222", "CCC333"]);
  for (const c of ["AAA111", "BBB222", "CCC333"]) assert.deepEqual(r.codes[c], { SUCCESS: 5 });
  assert.ok(maxOpen <= 4, `開いたページ ${maxOpen}`); // 公式へ同時に送る数は 1 コードずつのときと同じ（4 枚）
  // 同時に進んでいる：最初の数件に 2 つ以上のコードが混ざる
  assert.ok(new Set(log.slice(0, 4).map(x => x[2])).size >= 2);
});
