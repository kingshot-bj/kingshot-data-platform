// 総力の内訳（MightPulse の power stats・2026-12-18）。本物の SQLite に migration 0078 を当てて確かめる。
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { normalizePowerStats, savePowerStats, loadPowerStats, stalePowerStatIds, fetchPowerStats, powerStatLeaderboardEntries, loadPowerStatsGrowth, renderPowerStatsSection, runPowerStatsDailyRefresh, POWER_STATS_STALE_SECONDS } from "../src/player-power-stats.js";

function d1() {
  const raw = new DatabaseSync(":memory:");
  raw.exec("CREATE TABLE user_player_links (link_id TEXT PRIMARY KEY, user_id TEXT, governor_id TEXT, kingdom_id INTEGER, status TEXT)");
  raw.exec(readFileSync(new URL("../migrations/0078_player_power_stats.sql", import.meta.url), "utf8"));
  raw.exec(readFileSync(new URL("../migrations/0080_power_stats_queued_at.sql", import.meta.url), "utf8"));
  const stmt = sql => { let a = []; const st = {
    bind: (...x) => { a = x; return st; },
    all: async () => ({ results: raw.prepare(sql).all(...a) }),
    first: async () => raw.prepare(sql).get(...a) ?? null,
    run: async () => ({ meta: { changes: Number(raw.prepare(sql).run(...a).changes) } }),
    _exec: () => raw.prepare(sql).run(...a)
  }; return st; };
  return { raw, prepare: stmt, batch: async list => list.map(s => s._exec()) };
}
// ドキュメントの例（2026-12-18）
const DOC_STATS = { updated_at: 1797411600.0, troop_power: { value: 26153914, rank: 730 }, building_power: { value: 18400210, rank: 512 }, research_power: { value: 21877450, rank: 498 }, hero_power: { value: 12139515, rank: 847 }, hero_gear_power: { value: 2001110, rank: 1292 }, hero_total_power: { value: 14140625, rank: 903 }, governor_gear_power: { value: 5210400, rank: 611 }, governor_charm_power: { value: 3120800, rank: 702 }, pet_power: { value: 2804100, rank: 655 }, master_power: null };
const NOW = 1797415000;

test("内訳の読み方（null の項目は入れない・全部無ければ null）", () => {
  const s = normalizePowerStats(DOC_STATS);
  assert.equal(Object.keys(s).length, 9);
  assert.deepEqual(s.troop_power, { value: 26153914, rank: 730 });
  assert.equal(s.master_power, undefined);
  assert.equal(normalizePowerStats(null), null);
  assert.equal(normalizePowerStats({ master_power: null }), null);
});

test("保存・読み込み・取り直しの判定。内訳がまだ無い人は10分後に取り直せる", async () => {
  const db = d1();
  await savePowerStats(db, [{ governor_id: 123456789, kid: 1501, stats: DOC_STATS }, { governor_id: "222000001", kid: 1524, stats: null }], NOW);
  const m = await loadPowerStats(db, ["123456789", "222000001", "999"]);
  assert.equal(m.get("123456789").stats.research_power.value, 21877450);
  assert.equal(m.get("123456789").statsUpdatedAt, 1797411600);
  assert.equal(m.get("222000001").stats, null);
  assert.deepEqual(stalePowerStatIds(["123456789", "222000001", "999"], m, NOW), ["999"], "保存の無い人だけ（まだ内訳が無い人はすぐには取り直さない）");
  assert.deepEqual(stalePowerStatIds(["222000001"], m, NOW + 300), [], "5分後はまだ");
  assert.deepEqual(stalePowerStatIds(["222000001"], m, NOW + 700), ["222000001"], "10分を過ぎたら取り直す");
  assert.deepEqual(stalePowerStatIds(["123456789"], m, NOW + POWER_STATS_STALE_SECONDS - 60), []);
  // 内訳が後で空で返っても、前の値は消さない
  await savePowerStats(db, [{ governor_id: "123456789", kid: 1501, stats: null }], NOW + 100);
  assert.equal((await loadPowerStats(db, ["123456789"])).get("123456789").stats.troop_power.value, 26153914);
});

test("MightPulse から取る：50人ずつ・/players/stats?ids=…・保存・キーが無ければ止める", async () => {
  const db = d1(); const calls = [];
  const collect = async (env, opts) => {
    calls.push(opts);
    const ids = opts.query.ids.split(",");
    return { result: { data: { ok: true, players: ids.slice(0, -1).map(id => ({ governor_id: Number(id), kid: 1524, stats: DOC_STATS })), pending: [ids.at(-1)], not_found: [] } } };
  };
  const ids = Array.from({ length: 120 }, (_, i) => String(300000000 + i));
  const r = await fetchPowerStats({ DB: db }, ids, { collect, now: () => NOW });
  assert.deepEqual(calls.map(c => c.query.ids.split(",").length), [50, 50, 20]);
  assert.equal(calls[0].path, "/players/stats");
  assert.equal(r.saved, 117); assert.equal(r.pending, 3);
  const stop = await fetchPowerStats({ DB: db }, ids, { collect: async () => { const e = new Error("x"); e.code = "NO_API_POOL_KEY_AVAILABLE"; throw e; } });
  assert.deepEqual(stop.errors, ["NO_API_POOL_KEY_AVAILABLE"], "キーが無ければ残りは見送る");
});

test("比較・プレイヤーの表の行：ランキングに値がある項目は埋めない。英雄の3つは別の行（当てはめない）", () => {
  const s = normalizePowerStats(DOC_STATS);
  const rows = powerStatLeaderboardEntries(s, new Set(["troop_power", "gov_charm"]), { observedAt: 1797411600 });
  const keys = rows.map(r => r.key);
  assert.ok(!keys.includes("troop_power") && !keys.includes("gov_charm"), "ランキングにあるものはそのまま");
  assert.deepEqual(keys.sort(), ["building_power", "gov_gear", "pet_power", "ps_hero", "ps_hero_gear", "ps_hero_total", "research_power"].sort());
  const gear = rows.find(r => r.key === "gov_gear");
  assert.equal(gear.label, "領主装備"); assert.equal(gear.kingdom_rank, 611); assert.equal(gear.kingdom_rank_label, "#611");
  assert.ok(!keys.some(k => ["single_hero", "hero_total", "hero_no_equip", "hero_equip"].includes(k)), "英雄はランキングの項目に入れない");
});

test("伸び：7日前・30日前の記録との差。記録が足りなければ出さない", async () => {
  const db = d1();
  const at = d => Math.floor(Date.UTC(2026, 11, d, 3) / 1000);
  const withTroop = v => ({ ...DOC_STATS, troop_power: { value: v, rank: 700 } });
  await savePowerStats(db, [{ governor_id: "1000", kid: 1, stats: { ...withTroop(1000), updated_at: at(1) } }], at(1));
  await savePowerStats(db, [{ governor_id: "1000", kid: 1, stats: { ...withTroop(1500), updated_at: at(10) } }], at(10));
  await savePowerStats(db, [{ governor_id: "1000", kid: 1, stats: { ...withTroop(2000), updated_at: at(17) } }], at(17));
  const g = await loadPowerStatsGrowth(db, "1000", { now: at(17) });
  assert.equal(g.latestDay, "2026-12-17");
  assert.equal(g.growth[7].diff.troop_power, 500, "12/10 との差");
  assert.equal(g.growth[30], undefined, "30日前の記録は無い（12/1 は16日前）");
  const g2 = await loadPowerStatsGrowth(db, "1000", { now: at(17), periods: [7, 16] });
  assert.equal(g2.growth[16].diff.troop_power, 1000);
  const html = renderPowerStatsSection((await loadPowerStats(db, ["1000"])).get("1000"), g);
  assert.match(html, /総力の内訳/); assert.match(html, /部隊総力<\/th><td>2K<\/td><td>700位<\/td><td>\+500<\/td><td>—<\/td>/);
  assert.match(renderPowerStatsSection(undefined, null, { pending: true }), /取得しています/);
  assert.equal(renderPowerStatsSection(undefined, null), "");
});

test("毎日の記録：登録者（ACTIVE）のうち20時間より古い人・まだ無い人を取る", async () => {
  const db = d1();
  for (const [id, st] of [["1", "ACTIVE"], ["2", "ACTIVE"], ["3", "ACTIVE"], ["4", "DISABLED"]]) db.raw.prepare("INSERT INTO user_player_links VALUES (?, ?, ?, 1524, ?)").run("l" + id, "u" + id, id + "000", st);
  await savePowerStats(db, [{ governor_id: "1000", kid: 1524, stats: DOC_STATS }], NOW - 3600);       // 新しい → 取らない
  await savePowerStats(db, [{ governor_id: "2000", kid: 1524, stats: DOC_STATS }], NOW - 21 * 3600);  // 古い → 取る
  let asked = null;
  await runPowerStatsDailyRefresh({ DB: db }, { now: NOW, fetch: async (env, ids) => { asked = ids.sort(); return {}; } });
  assert.deepEqual(asked, ["2000", "3000"]);
});

test("つなぎ：比較 API・プレイヤーページ・cron・migration", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const cmp = index.slice(index.indexOf("async function handlePlayerCompareApi"), index.indexOf("async function handlePlayerCompareApi") + 30000);
  assert.match(cmp, /const powerStats = canReadLeaderboardRanks \? await loadPowerStats\(env\.DB, ids\)/);
  assert.match(cmp, /powerStatLeaderboardEntries\(ps\.stats, new Set\(leaderboardData\.map\(normalizeBoardKey\)\)/);
  assert.match(cmp, /executionContext\.waitUntil\(fetchPowerStats\(env, powerStatsPending/);
  assert.match(index, /renderPowerStatsSection\(psStored\.get\(psId\), psGrowth/);
  assert.match(index, /executionContext\.waitUntil\(runPowerStatsDailyRefresh\(env\)/);
  assert.match(index, /else if\(d\.powerStatsPending>0&&!window\.__eePsRetry\)/);
});

test("同盟比較：保存済みの内訳を各同盟に渡し、合計の表を出す・最新を取得で古いメンバーを取る", async () => {
  const { renderAllianceComparePage } = await import("../src/alliance-compare.js");
  const html = renderAllianceComparePage({ alliances: [{ kid: 1, abbr: "A", members: [{ id: "1", power: 5 }], powerStats: { "1": { troop_power: 3 } } }, { kid: 2, abbr: "B", members: [{ id: "2", power: 4 }] }], targets: [{ kid: 1, tag: "A" }, { kid: 2, tag: "B" }] });
  assert.match(html, /"ps":\{"1":\{"troop_power":3\}\}/);
  assert.match(html, /function breakdown\(T,label\)/);
  for (const s of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(s[1]);
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(src, /a\.powerStats = ps/);
  assert.match(src, /purpose: "ALLIANCE_COMPARE_POWER_STATS"/);
});

test("予約中（内訳がまだ無い）の人は、cron が2時間のあいだ10分おきに自動で取り直す", async () => {
  const db = d1();
  const T0 = 1_800_000_000;
  await savePowerStats(db, [{ governor_id: "111", kid: 1, stats: null }], T0);
  let asked = [];
  let opts = null;
  const f = async (env, ids, o) => { asked = ids; opts = o; return {}; };
  await runPowerStatsDailyRefresh({ DB: db }, { now: T0 + 300, fetch: f });
  assert.deepEqual(asked, [], "10分たつまでは取らない");
  await runPowerStatsDailyRefresh({ DB: db }, { now: T0 + 601, fetch: f });
  assert.deepEqual(asked, ["111"]);
  assert.equal(opts.wait, 20, "予約中の人は wait を付ける（付けないと空のまま）");
  // もう一度空で返っても、最初の予約時刻は変わらない → 2時間を過ぎたら取りに行かない
  await savePowerStats(db, [{ governor_id: "111", kid: 1, stats: null }], T0 + 3 * 3600);
  asked = [];
  await runPowerStatsDailyRefresh({ DB: db }, { now: T0 + 3 * 3600 + 700, fetch: f });
  assert.deepEqual(asked, []);
  // 取れたら予約は消える
  await savePowerStats(db, [{ governor_id: "111", kid: 1, stats: { troop_power: { value: 5, rank: 1 } } }], T0 + 4 * 3600);
  assert.equal((await loadPowerStats(db, ["111"])).get("111").stats.troop_power.value, 5);
});

test("管理：内訳が取れない原因を見る（MightPulse の返事の要約・50人まで）", async () => {
  const { inspectPowerStats } = await import("../src/player-power-stats.js");
  const db = d1();
  let q = null;
  const r = await inspectPowerStats({ DB: db }, ["111", "222", "x"], { wait: 99, now: 1_800_000_000, collect: async (env, o) => { q = o.query; return { result: { data: { players: [{ governor_id: 111, stats: null, refresh: "failed" }, { governor_id: 222, stats: { troop_power: { value: 1, rank: 2 } } }], refresh: { failed: 1 }, pending: [] } } }; } });
  assert.equal(q.ids, "111,222"); assert.equal(q.wait, "30");
  assert.deepEqual(r.players.map(p => [p.governor_id, p.has_stats, p.refresh]), [["111", false, "failed"], ["222", true, null]]);
  assert.deepEqual(r.refresh, { failed: 1 });
});

test("wait を付けると MightPulse に渡す（30秒まで）", async () => {
  let q = null;
  await fetchPowerStats({ DB: d1() }, ["111"], { wait: 50, collect: async (env, o) => { q = o.query; return { result: { data: { players: [] } } }; } });
  assert.equal(q.wait, "30");
});
