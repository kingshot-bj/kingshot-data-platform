import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderPublicKingdomPage, renderPublicKingdomsIndex, renderRobotsTxt, renderSitemapXml, compactNumber } from "../src/public-pages.js";

const data = {
  catalog: { kid: 1524, name: "1524" },
  players: [{ rank: 1, nick_name: "<script>x</script>", score: 9876543210, abbr: "TNC" }],
  alliances: [{ rank: 1, abbr: "TNC", name: "にゃっぷ", score: 13600000000 }],
  matchup: { season: 23, opponent: 1530 },
  age: 325,
  score: null,
  growth: { latest: { power: 123456789012, power_rank: 10, power_gain_7d: 2000000000, player_count: 900 }, latestAt: 1793577600, comparisons: [{ label: "7日前", snapshot: { power: 120000000000, power_rank: 12 } }] }
};

test("public kingdom page: SEO tags, escaped content, KvK link and a login call to action", () => {
  const html = renderPublicKingdomPage(1524, data, { origin: "https://eagleeye-ks.com" });
  assert.match(html, /<title>王国1524の戦力・ランキング・KvK情報｜キングショット \| EagleEye<\/title>/);
  assert.match(html, /<meta name="description" content="キングショット（KingShot）王国1524の総力123B/);
  assert.match(html, /<link rel="canonical" href="https:\/\/eagleeye-ks\.com\/k\/1524">/);
  assert.match(html, /application\/ld\+json[\s\S]*BreadcrumbList/);
  assert.ok(!html.includes("<script>x</script>"), "player names are escaped");
  assert.match(html, /href="\/k\/1530">王国 1530/);
  // 戦力順位（power_rank）は意味が未確認なので出さない（2026-11-15・AdSense の品質対応）。
  assert.doesNotMatch(html, /戦力順位/);
  assert.match(html, /Discordでログイン/);
  assert.match(html, /APIキー/);
  assert.match(renderPublicKingdomPage(1524, data, { origin: "", signedIn: true }), /\/kingdom\?kid=1524/);
});

test("pages without data still render helpful text", () => {
  const html = renderPublicKingdomPage(9, { catalog: null, players: [], alliances: [], matchup: null, score: null, growth: null }, {});
  assert.match(html, /集計データはまだありません/);
  // 個人ランキングが無い王国では、空の欄（「自動で取得されます」）を出さない（2026-11-15・AdSense の品質対応）。
  assert.doesNotMatch(html, /ウォッチリストに入ると自動で取得|個人総力ランキング（上位10人）/);
});

test("index, robots and sitemap", () => {
  const index = renderPublicKingdomsIndex([1, 2, 101, 1524], { origin: "https://x" });
  assert.match(index, /王国 1〜100[\s\S]*href="\/k\/2"/);
  assert.match(index, /王国 1501〜1600[\s\S]*href="\/k\/1524"/);
  const robots = renderRobotsTxt("https://x");
  assert.match(robots, /Disallow: \/api\//);
  assert.match(robots, /Sitemap: https:\/\/x\/sitemap\.xml/);
  const sm = renderSitemapXml("https://x", [1524], "2026-11-02");
  assert.match(sm, /<loc>https:\/\/x\/k\/1524<\/loc><lastmod>2026-11-02<\/lastmod>/);
  assert.equal(compactNumber(123456789012), "123B");
});

test("routes are public and cached for signed-out visitors", () => {
  const src = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(src, /url\.pathname === "\/robots\.txt"/);
  assert.match(src, /url\.pathname === "\/sitemap\.xml"/);
  assert.match(src, /url\.pathname === "\/kingdoms"\) return await servePublicPage/);
  assert.match(src, /\\\/k\\\/\(\\d\{1,6\}\)/);
  assert.match(src, /async function servePublicPage[\s\S]*?if \(auth\?\.status === "ACTIVE"\) return toResponse\(await render\(true\)\)[\s\S]*?return servePublicCached/);
  assert.match(src, /response\.headers\.set\("cache-control", "public, max-age=" \+ maxAge\)/);
});

test("SEO：存在しない王国は404・検索に載せない。データがない王国も載せない", async () => {
  const { publicKingdomExists, renderPublicKingdomNotFound } = await import("../src/public-pages.js");
  const db = rows => ({ prepare: () => ({ bind: () => ({ first: async () => rows }) }) });
  assert.equal(await publicKingdomExists(db({ ok: 1 }), 1524), true);
  assert.equal(await publicKingdomExists(db(null), 99999), false);
  assert.equal(await publicKingdomExists(db(null), 0), false);
  const nf = renderPublicKingdomNotFound(99999);
  assert.match(nf, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(nf, /rel="canonical"/);
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /\(await publicKingdomExists\(env\.DB, kid\)\) \? renderPublicKingdomPage\([\s\S]*?: eagleEyeHtmlResponse\(renderPublicKingdomNotFound\(kid\), 404\), PUBLIC_CACHE_TTL\.data\)/);
  const empty = renderPublicKingdomPage(9, { catalog: { kid: 9 }, players: [], alliances: [], matchup: null, score: null, growth: null }, { origin: "https://eagleeye-ks.com" });
  assert.match(empty, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(empty, /rel="canonical"/);
  assert.match(renderPublicKingdomPage(1524, data, { origin: "https://eagleeye-ks.com" }), /rel="canonical"/);
});

test("SEO：タイムラインの全体表は専用ページへ（王国ページで全ページ同じ文章を出さない）", async () => {
  const { renderPublicTimelinePage } = await import("../src/public-pages.js");
  const html = renderPublicKingdomPage(1524, { ...data, age: 301 }, { origin: "https://eagleeye-ks.com" });
  assert.match(html, /<a href="\/kingdom-timeline">タイムライン全体/);
  assert.doesNotMatch(html, /<details class="tl-all">/);
  assert.match(html, /次に解放されるもの/);
  const page = renderPublicTimelinePage({ origin: "https://eagleeye-ks.com" });
  assert.match(page, /<link rel="canonical" href="https:\/\/eagleeye-ks\.com\/kingdom-timeline">/);
  assert.match(page, /第7世代 SSR英雄/);
  assert.match(renderSitemapXml("https://eagleeye-ks.com", [1]), /<loc>https:\/\/eagleeye-ks\.com\/kingdom-timeline<\/loc>/);
  // ログイン後の王国ページは従来どおりページ内で全体を開ける
  const portal = readFileSync(new URL("../src/kingdom-portal.js", import.meta.url), "utf8");
  assert.match(portal, /renderKingdomTimelineSection\(timelineAge, \{ kid \}\)/);
});

test("SEO：関連する王国（総力が近い・近い番号）へのリンク。読み取りは主キーの範囲と全王国の集計（キャッシュ）だけ", async () => {
  const html = renderPublicKingdomPage(1524, { ...data, nearKids: [1520, 1523, 1525], similar: [{ kid: 1530, power: 1.2e11 }] }, { origin: "" });
  assert.match(html, /<h2>関連する王国<\/h2>/);
  assert.match(html, /<small>総力が近い王国<\/small><a href="\/k\/1530">王国 1530<em>120B<\/em>/);
  assert.doesNotMatch(html, /戦力順位/);
  assert.match(html, /href="\/k\/1523">王国 1523<\/a>/);
  assert.doesNotMatch(renderPublicKingdomPage(1524, data, { origin: "" }), /関連する王国/);
  const src = readFileSync(new URL("../src/public-pages.js", import.meta.url), "utf8");
  assert.match(src, /FROM kingdom_catalog WHERE kid BETWEEN \? AND \? AND kid <> \?/);
  assert.doesNotMatch(src, /power_rank BETWEEN/, "power_rank は使わない");
  assert.match(src, /loadAllKingdomStats\(db\)/);
  const mig = readFileSync(new URL("../migrations/0072_kingdom_stats_power_rank_index.sql", import.meta.url), "utf8");
  assert.match(mig, /CREATE INDEX IF NOT EXISTS idx_kingdom_stats_current_power_rank ON kingdom_stats_current \(power_rank\)/);
  const stats = readFileSync(new URL("../src/kingdom-stats.js", import.meta.url), "utf8");
  assert.match(stats, /idx_kingdom_stats_current_power_rank/);
});

test("robots.txt：ログイン必須のページはクローラーに来させない。公開ページ・サイトマップのURLは止めない", () => {
  const robots = renderRobotsTxt("https://eagleeye-ks.com");
  const rules = robots.split("\n").filter(l => l.startsWith("Disallow: ")).map(l => l.slice(10));
  // Google の解釈：前方一致、末尾の $ は「ここで終わり」
  const blocked = path => rules.some(r => r.endsWith("$") ? path === r.slice(0, -1) : path.startsWith(r));
  for (const p of ["/player?governor_id=1", "/players", "/player-watchlist", "/player/compare?governor_id=1", "/alliance?kid=1&tag=A", "/kingdom?kid=1524", "/kingdom/rankings", "/kingdom/alliances", "/kvk", "/kvk?kid=1", "/watchlist", "/kingdom-watchlist", "/kingdom-catalog"]) assert.ok(blocked(p), "blocked: " + p);
  for (const p of ["/", "/news", "/k/1524", "/kingdoms", "/kingdom-timeline", "/kvk/s23", "/kvk/matchups", "/hero-catalog", "/heroes/amadeus", "/tools/gold", "/tools/hero-shards", "/about", "/privacy", "/terms", "/support", "/status"]) assert.ok(!blocked(p), "allowed: " + p);
  const sitemap = renderSitemapXml("https://eagleeye-ks.com", [1, 1524], undefined, ["/kvk/s23"]);
  for (const loc of sitemap.match(/<loc>[^<]+<\/loc>/g)) assert.ok(!blocked(loc.slice(5, -6).replace("https://eagleeye-ks.com", "")), loc);
});

test("SEO：王国ページの見出しに「キングショット」、タイムラインにパンくず、KvKの「2位以降」はnofollow、ホームからタイムライン", async () => {
  const { renderPublicTimelinePage } = await import("../src/public-pages.js");
  assert.match(renderPublicKingdomPage(1524, data, { origin: "https://eagleeye-ks.com" }), /<h1>キングショット 王国 1524/);
  const tl = renderPublicTimelinePage({ origin: "https://eagleeye-ks.com" });
  assert.match(tl, /"@type":"BreadcrumbList"/);
  assert.match(tl, /"name":"王国タイムライン","item":"https:\/\/eagleeye-ks\.com\/kingdom-timeline"/);
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /<a href="\/kingdom-timeline"><h3 class="ee-h"><b>王国タイムライン<\/b>/);
});

test("薄い王国ページ（開設60日未満・秘境の試練なし）は noindex・広告タグなし。サイトマップからも外す", async () => {
  const { isThinKingdom, loadIndexableKingdomIds, THIN_KINGDOM_MIN_AGE } = await import("../src/public-pages.js");
  const { injectAdsense } = await import("../src/adsense.js");
  assert.equal(THIN_KINGDOM_MIN_AGE, 60);
  assert.equal(isThinKingdom({ age: null }), true);
  assert.equal(isThinKingdom({ age: 59 }), true);
  assert.equal(isThinKingdom({ age: 60 }), false);
  assert.equal(isThinKingdom({ age: 10, hasMystic: true }), false);
  const young = renderPublicKingdomPage(2640, { ...data, age: 5, mystic: null }, { origin: "https://eagleeye-ks.com" });
  assert.match(young, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(young, /rel="canonical"/);
  assert.equal(injectAdsense(young, "pub-1234567890123456"), young, "noindex のページに広告タグを入れない");
  const youngWithMystic = renderPublicKingdomPage(2580, { ...data, age: 37, mystic: { stages: [{ key: "coliseum" }] } }, { origin: "https://eagleeye-ks.com" });
  assert.match(youngWithMystic, /rel="canonical"/);
  assert.match(renderPublicKingdomPage(1524, data, { origin: "https://eagleeye-ks.com" }), /rel="canonical"/);

  // サイトマップ用：カタログ・全王国の集計・秘境の試練から（集計が読めないときは全部）
  const fakeDb = (statsRows, mysticRows) => ({ prepare: sql => ({
    bind: () => ({ all: async () => ({ results: [] }), first: async () => null }),
    all: async () => sql.includes("kingdom_catalog") ? { results: [{ kid: 1 }, { kid: 2 }, { kid: 3 }] }
      : sql.includes("kingdom_stats_current") ? (statsRows ? { results: statsRows } : Promise.reject(new Error("x")))
      : sql.includes("kvk_mystic_summary") ? { results: mysticRows } : { results: [] }
  }) });
  const ids = await loadIndexableKingdomIds(fakeDb([{ kid: 1, age_days: 300, power: 30 }, { kid: 2, age_days: 10, power: 20 }, { kid: 3, age_days: 20, power: 10 }], [{ kid: 3, season: 24, boards_json: JSON.stringify({ coliseum: { best: 100 } }), fetched_at: 1 }]));
  assert.deepEqual(ids, [1, 3], "開設10日・秘境なしの王国2だけ外す");
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /renderSitemapXml\(publicOrigin\(request, env\), await loadIndexableKingdomIds\(env\.DB\)/);
});

test("検索に載せる王国は総力の上位300まで（2026-12-19 AdSense の再不合格への対応）。ページは見られる", async () => {
  const { isThinKingdom, loadIndexableKingdomIds, INDEXABLE_KINGDOM_TOP } = await import("../src/public-pages.js");
  const { injectAdsense } = await import("../src/adsense.js");
  assert.equal(INDEXABLE_KINGDOM_TOP, 300);
  assert.equal(isThinKingdom({ age: 400, hasMystic: true, powerRank: 300 }), false);
  assert.equal(isThinKingdom({ age: 400, hasMystic: true, powerRank: 301 }), true);
  assert.equal(isThinKingdom({ age: 400, powerRank: null }), false, "順位が分からないときは今までの条件だけ");
  const low = renderPublicKingdomPage(1524, { ...data, insights: { ...(data.insights || {}), total: 2000, powerRank: 1200 } }, { origin: "https://eagleeye-ks.com" });
  assert.match(low, /<meta name="robots" content="noindex">/);
  assert.equal(injectAdsense(low, "pub-1234567890123456"), low, "下位の王国のページに広告タグを入れない");
  const top = renderPublicKingdomPage(1524, { ...data, insights: { ...(data.insights || {}), total: 2000, powerRank: 12 } }, { origin: "https://eagleeye-ks.com" });
  assert.match(top, /rel="canonical"/);

  const kids = Array.from({ length: 350 }, (_, i) => ({ kid: i + 1 }));
  const db = { prepare: sql => ({
    bind: () => ({ all: async () => ({ results: [] }), first: async () => null }),
    all: async () => sql.includes("kingdom_catalog") ? { results: kids }
      : sql.includes("kingdom_stats_current") ? { results: kids.map(k => ({ kid: k.kid, age_days: 500, power: 1000 - k.kid })) }
      : { results: [] }
  }) };
  const { resetKingdomInsightsCache, resetKingdomMysticCache } = await import("../src/kingdom-insights.js");
  resetKingdomInsightsCache(); resetKingdomMysticCache();  // 前のテストの集計を使わない
  const ids = await loadIndexableKingdomIds(db);
  assert.equal(ids.length, 300);
  assert.deepEqual([ids[0], ids.at(-1)], [1, 300], "総力の大きい順に上位300だけ");
});
