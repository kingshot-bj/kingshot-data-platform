import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeGiftCode, parseKingshotNet, parseKingshotMastery, fetchGiftCodeSources, saveDiscoveredGiftCodes, runGiftCodeDiscovery, listPublicGiftCodes, adminGiftCodeAction, renderGiftCodesPage, renderAdminGiftCodesPage } from "../src/gift-codes.js";
import { renderSitemapXml } from "../src/public-pages.js";

// 小さな D1 の代わり（gift_codes だけ）
function fakeDb() {
  const rows = new Map();
  const run = (sql, a) => {
    if (sql.startsWith("SELECT code, sources, expires_at FROM gift_codes WHERE code IN")) return { results: a.filter(c => rows.has(c)).map(c => rows.get(c)) };
    if (sql.startsWith("INSERT INTO gift_codes (code, status, sources, first_seen_at, last_listed_at, expires_at, updated_at)")) { const [code, sources, first, listed, exp, upd] = a; rows.set(code, { code, status: "CANDIDATE", sources, first_seen_at: first, last_listed_at: listed, expires_at: exp, added_by_user_id: null, updated_at: upd }); return {}; }
    if (sql.startsWith("UPDATE gift_codes SET sources")) { const [sources, listed, exp, upd, code] = a; Object.assign(rows.get(code), { sources, last_listed_at: listed, expires_at: exp ?? rows.get(code).expires_at, updated_at: upd }); return {}; }
    if (sql.startsWith("UPDATE gift_codes SET status = 'EXPIRED'")) { const [, now] = a; for (const r of rows.values()) if (["CANDIDATE", "ACTIVE"].includes(r.status) && r.expires_at != null && r.expires_at <= now) r.status = "EXPIRED"; return {}; }
    if (sql.includes("WHERE status IN ('CANDIDATE', 'ACTIVE') AND (expires_at IS NULL OR expires_at > ?)")) { const [now, since] = a; return { results: [...rows.values()].filter(r => ["CANDIDATE", "ACTIVE"].includes(r.status) && (r.expires_at == null || r.expires_at > now) && (r.added_by_user_id || r.last_listed_at >= since)) }; }
    if (sql.startsWith("INSERT INTO gift_codes (code, status, sources, first_seen_at, last_listed_at, added_by_user_id, updated_at)")) { const [code, first, listed, user, upd] = a; const r = rows.get(code); if (r) Object.assign(r, { status: r.status === "DISABLED" ? "CANDIDATE" : r.status, added_by_user_id: user }); else rows.set(code, { code, status: "CANDIDATE", sources: "manual", first_seen_at: first, last_listed_at: listed, added_by_user_id: user, updated_at: upd }); return {}; }
    if (sql.startsWith("UPDATE gift_codes SET status = ?")) { const [st, , code] = a; const r = rows.get(code); if (!r || (sql.includes("AND status = 'DISABLED'") && r.status !== "DISABLED")) return { meta: { changes: 0 } }; r.status = st; return { meta: { changes: 1 } }; }
    throw new Error("unexpected sql " + sql);
  };
  const stmt = sql => { let a = []; const s = { bind: (...x) => { a = x; return s; }, all: async () => run(sql, a), run: async () => run(sql, a), first: async () => (run(sql, a).results || [])[0] }; s._exec = () => run(sql, a); return s; };
  return { rows, prepare: stmt, batch: async list => list.map(x => x._exec()) };
}

const KSN = { status: "success", data: { giftCodes: [{ code: "SAUL1130", expiresAt: null }, { code: "vip777", expiresAt: "2026-12-31T00:00:00.000Z" }, { code: "bad code!", expiresAt: null }] } };
const KSM = { codes: [{ code: "KS27TGS", status: "Active" }, { code: "VIP777", status: "Active" }, { code: "OLD1", status: "Expired" }] };
const fetchOk = async url => ({ ok: true, json: async () => (url.includes("kingshot.net") ? KSN : KSM) });

test("コードの形と2つのリストの読み方", () => {
  assert.equal(normalizeGiftCode(" vip777 "), "VIP777");
  assert.equal(normalizeGiftCode("bad code!"), "");
  assert.deepEqual(parseKingshotNet(KSN).map(x => x.code), ["SAUL1130", "VIP777"]);
  assert.equal(parseKingshotNet(KSN)[1].expiresAt, Date.parse("2026-12-31T00:00:00.000Z") / 1000);
  assert.deepEqual(parseKingshotMastery(KSM).map(x => x.code), ["KS27TGS", "VIP777"], "Expired は使わない");
  assert.throws(() => parseKingshotNet({}), /giftCodes/);
});

test("2つのリストをまとめる。片方が読めなくても続く", async () => {
  const both = await fetchGiftCodeSources(fetchOk);
  assert.deepEqual(both.codes.map(c => c.code).sort(), ["KS27TGS", "SAUL1130", "VIP777"]);
  assert.deepEqual(both.codes.find(c => c.code === "VIP777").sources, ["kingshot.net", "kingshotmastery"]);
  assert.equal(both.errors.length, 0);
  const one = await fetchGiftCodeSources(async url => url.includes("kingshot.net") ? { ok: false, status: 503 } : { ok: true, json: async () => KSM });
  assert.deepEqual(one.codes.map(c => c.code).sort(), ["KS27TGS", "VIP777"]);
  assert.match(one.errors[0].message, /HTTP 503/);
});

test("保存：新しいコードは候補、知っているコードは更新、期限切れは EXPIRED。公開一覧に出す条件", async () => {
  const db = fakeDb(); const now = 1796280000;
  const { codes } = await fetchGiftCodeSources(fetchOk);
  assert.deepEqual((await saveDiscoveredGiftCodes(db, codes, now)).sort(), ["KS27TGS", "SAUL1130", "VIP777"]);
  assert.deepEqual(await saveDiscoveredGiftCodes(db, codes, now + 1800), [], "2回目は新しいコードなし");
  assert.equal(db.rows.get("VIP777").sources, "kingshot.net,kingshotmastery");
  assert.equal(db.rows.get("SAUL1130").status, "CANDIDATE");
  // 期限切れ
  await saveDiscoveredGiftCodes(db, [], now);
  await saveDiscoveredGiftCodes(db, [{ code: "VIP777", sources: ["kingshot.net"], expiresAt: null }], Date.parse("2027-01-02") / 1000);
  assert.equal(db.rows.get("VIP777").status, "EXPIRED");
  // リストから消えて6時間たったコードは公開一覧に出さない
  const later = now + 7 * 3600;
  assert.deepEqual((await listPublicGiftCodes(db, later)).map(r => r.code), []);
  assert.deepEqual((await listPublicGiftCodes(db, now + 3600)).map(r => r.code).sort(), ["KS27TGS", "SAUL1130"]);
});

test("30分に1回だけ読む（cron は5分ごと）", async () => {
  const db = fakeDb(); let calls = 0;
  const f = async url => { calls++; return fetchOk(url); };
  const tick = 1800 * 998000; // 30分ちょうど
  assert.equal((await runGiftCodeDiscovery({ DB: db }, { now: tick + 5 * 60, fetchImpl: f })).skipped, "NOT_THIS_TICK");
  assert.equal(calls, 0);
  const r = await runGiftCodeDiscovery({ DB: db }, { now: tick + 60, fetchImpl: f });
  assert.equal(calls, 2); assert.equal(r.fresh.length, 3);
});

test("管理：手で足す・止める・戻す。手で足したコードはリストに無くても公開一覧に出る", async () => {
  const db = fakeDb(); const now = 1796280000;
  assert.equal((await adminGiftCodeAction(db, { action: "add", code: "new2026", userId: "u1" }, now)).code, "NEW2026");
  assert.deepEqual((await listPublicGiftCodes(db, now + 30 * 86400)).map(r => r.code), ["NEW2026"]);
  assert.ok((await adminGiftCodeAction(db, { action: "disable", code: "NEW2026" }, now)).ok);
  assert.deepEqual(await listPublicGiftCodes(db, now), []);
  assert.ok((await adminGiftCodeAction(db, { action: "enable", code: "NEW2026" }, now)).ok);
  assert.equal((await adminGiftCodeAction(db, { action: "add", code: "x" }, now)).error, "INVALID_CODE_FORMAT");
  assert.equal((await adminGiftCodeAction(db, { action: "disable", code: "NOPE1" }, now)).status, 404);
});

test("公開ページ：canonical・コピー・公式の交換センターへの案内・言い切り。管理画面は noindex", () => {
  const html = renderGiftCodesPage([{ code: "SAUL1130", first_seen_at: 1796280000, expires_at: null }], { origin: "https://eagleeye-ks.com", now: 1796280000 });
  assert.match(html, /<link rel="canonical" href="https:\/\/eagleeye-ks\.com\/gift-codes">/);
  assert.match(html, /data-code="SAUL1130"/);
  // 期限は日本時間の日時まで
  assert.match(renderGiftCodesPage([{ code: "KS27TGS", first_seen_at: 1796280000, expires_at: Date.UTC(2026, 11, 31, 23, 59, 59) / 1000 }], { origin: "https://x" }), /2027\/1\/1 8:59まで（日本時間）/);
  assert.match(html, /ks-giftcode\.centurygame\.com/);
  assert.match(html, /EagleEye 調べ/);
  assert.doesNotMatch(html, /準備中/); // 自動受け取りは動いている（2026-12-03）
  assert.match(html, /ADVANCED 以上の会員で、領主IDを登録している方は/);
  assert.doesNotMatch(html, /とする解説|意見が分かれ|kingshotmastery|kingshot\.net/);
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => new Function(m[1]));
  assert.match(renderGiftCodesPage([], { origin: "https://x" }), /いま使えるコードは確認できていません/);
  const admin = renderAdminGiftCodesPage([{ code: "A1B2", status: "CANDIDATE", sources: "manual", first_seen_at: 1 }]);
  assert.match(admin, /<meta name="robots" content="noindex">/);
  for (const m of admin.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => new Function(m[1]));
});

test("つなぎ：ルート・cron・サイトマップ・ホーム・migration", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /url\.pathname === "\/gift-codes"\) return await servePublicCached/);
  assert.match(index, /url\.pathname === "\/api\/admin\/gift-codes"\) \{\s*const guard = await requireAdmin/);
  assert.ok(index.indexOf("isSameOriginRequest(request)", index.indexOf('"/api/admin/gift-codes"')) < index.indexOf("adminGiftCodeAction(env.DB", index.indexOf('"/api/admin/gift-codes"')));
  assert.match(index, /await runGiftCodeDiscovery\(env\)/);
  assert.match(renderSitemapXml("https://x", [1]), /<loc>https:\/\/x\/gift-codes<\/loc>/);
  assert.match(readFileSync(new URL("../src/home-visitor.js", import.meta.url), "utf8"), /"\/gift-codes", "🎁", "ギフトコード"/);
  assert.match(readFileSync(new URL("../migrations/0075_gift_codes.sql", import.meta.url), "utf8"), /CREATE TABLE IF NOT EXISTS gift_codes/);
});

import { extractGiftCodesFromMessage, parseValidUntil, fetchDiscordGiftCodes } from "../src/gift-codes.js";

const OFFICIAL_POST = { id: "1300000000000000010", timestamp: "2026-09-25T13:10:00.000Z", content: "@here\n🎁 Gift Code: `MIDAUTUMN26`\n📅 Valid Until: September 29, 23:59 (UTC+0)\n🔗 Redeem on Website: https://ks-giftcode.centurygame.com/\n🕹️ Check All available codes: https://kingshotwiki.com/giftcodes/\n🎯 Kingshot Official Store: https://store.centurygames.com/kingshot?code=aacf49817d", embeds: [{ title: "Gift Code Center", description: "Kingshot is an innovative idle medieval survival game" }] };

test("公式 Discord の投稿からコードと期限を取り出す（ふつうの言葉や URL は拾わない）", () => {
  const r = extractGiftCodesFromMessage(OFFICIAL_POST);
  assert.deepEqual(r.map(x => x.code), ["MIDAUTUMN26"]);
  assert.equal(r[0].expiresAt, Date.UTC(2026, 8, 29, 23, 59, 59) / 1000);
  assert.deepEqual(extractGiftCodesFromMessage({ content: "Check all codes: https://x\nRedeem code: here", timestamp: "2026-01-01T00:00:00Z" }), []);
  assert.deepEqual(extractGiftCodesFromMessage({ content: "ギフトコード：FORTHEKINGDOM", timestamp: "2026-11-05T00:00:00Z" }).map(x => x.code), ["FORTHEKINGDOM"]);
  // 年をまたぐ期限（12月の投稿で「January 3」）
  assert.equal(parseValidUntil("Valid Until: January 3, 12:00 (UTC+0)", Date.UTC(2026, 11, 30) / 1000), Date.UTC(2027, 0, 3, 12, 0, 59) / 1000);
  assert.equal(parseValidUntil("no date", 1), null);
});

test("#ギフコ を読む：前回より新しい投稿だけ・最後の投稿を覚える・本文が空なら覚えない", async () => {
  const state = new Map(); const calls = [];
  const db = { prepare: sql => { let a = []; const s = { bind: (...x) => { a = x; return s; }, first: async () => sql.startsWith("SELECT cursor") ? (state.has(a[0]) ? { cursor: state.get(a[0]) } : null) : null, run: async () => { if (sql.startsWith("INSERT INTO gift_code_feed_state")) state.set("discord", a[0]); return {}; } }; return s; } };
  const env = { DB: db, DISCORD_BOT_TOKEN: "t", GIFT_CODE_DISCORD_CHANNEL_ID: "1577962284729237575" };
  let reply = [OFFICIAL_POST, { id: "1300000000000000005", timestamp: "2026-09-20T00:00:00Z", content: "hello" }];
  const f = async (url, init) => { calls.push({ url, auth: init.headers.authorization }); return { ok: true, json: async () => reply }; };
  const r1 = await fetchDiscordGiftCodes(env, { fetchImpl: f });
  assert.deepEqual(r1.codes.map(c => c.code), ["MIDAUTUMN26"]);
  assert.match(calls[0].url, /channels\/1577962284729237575\/messages\?limit=50$/);
  assert.equal(calls[0].auth, "Bot t");
  assert.equal(state.get("discord"), "1300000000000000010", "いちばん新しい投稿を覚える");
  reply = [];
  await fetchDiscordGiftCodes(env, { fetchImpl: f });
  assert.match(calls[1].url, /after=1300000000000000010$/);
  // 本文が空（MESSAGE CONTENT INTENT がオフ）：カーソルを進めない
  reply = [{ id: "1300000000000000099", content: "", embeds: [] }];
  const r3 = await fetchDiscordGiftCodes(env, { fetchImpl: f });
  assert.equal(r3.noContent, true);
  assert.equal(state.get("discord"), "1300000000000000010");
  // 2026-12-03 の不具合：自動メッセージ（type 12 のフォロー追加）に本文があっても、普通の投稿が空なら読めていない
  reply = [{ id: "1300000000000000098", type: 0, content: "", embeds: [], attachments: [] }, { id: "1300000000000000097", type: 12, content: "Kingshot #giveaway-n-code" }];
  const r4 = await fetchDiscordGiftCodes(env, { fetchImpl: f });
  assert.equal(r4.noContent, true);
  assert.equal(state.get("discord"), "1300000000000000010", "カーソルを進めない");
  // 自動メッセージだけなら読めている（進める）
  reply = [{ id: "1300000000000000101", type: 12, content: "Kingshot.net #gift-codes" }];
  await fetchDiscordGiftCodes(env, { fetchImpl: f });
  assert.equal(state.get("discord"), "1300000000000000101");
  assert.equal((await fetchDiscordGiftCodes({ DB: db }, { fetchImpl: f })).skipped, "NOT_CONFIGURED");
});

test("cron：Discord は毎回、公開リストは30分に1回。Discord が落ちても公開リストは読む", async () => {
  const db = fakeDb(); const urls = [];
  db.prepare = (orig => sql => sql.includes("gift_code_feed_state") ? { bind() { return this; }, first: async () => null, run: async () => ({}) } : orig(sql))(db.prepare);
  const env = { DB: db, DISCORD_BOT_TOKEN: "t", GIFT_CODE_DISCORD_CHANNEL_ID: "1577962284729237575" };
  const f = async url => { urls.push(url); if (url.includes("discord.com")) return { ok: true, json: async () => [OFFICIAL_POST] }; return fetchOk(url); };
  const tick = 1800 * 998000;
  const off = await runGiftCodeDiscovery(env, { now: tick + 10 * 60, fetchImpl: f });
  assert.deepEqual(off.fresh, ["MIDAUTUMN26"]);
  assert.equal(urls.filter(u => !u.includes("discord.com")).length, 0, "30分ちょうどでなければ公開リストは読まない");
  const down = async url => { if (url.includes("discord.com")) return { ok: false, status: 403 }; return fetchOk(url); };
  const on = await runGiftCodeDiscovery(env, { now: tick + 60, fetchImpl: down });
  assert.match(on.errors[0].message, /discord: HTTP 403/);
  assert.equal(on.fresh.length, 3);
});
