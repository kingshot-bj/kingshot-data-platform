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
  assert.match(html, /ks-giftcode\.centurygame\.com/);
  assert.match(html, /EagleEye 調べ/);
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
