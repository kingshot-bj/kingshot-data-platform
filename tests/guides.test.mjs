// 読み物：イベントの基本（/guides・2026-11-19）。
import test from "node:test";
import assert from "node:assert/strict";
import { renderGuidesIndex, renderGuide, GUIDE_LIST, GUIDE_PATHS } from "../src/guides.js";
import { renderSitemapXml, renderRobotsTxt } from "../src/public-pages.js";

const origin = "https://eagleeye-ks.com";

test("一覧と7本の記事が出る（canonical・パンくず・記事の構造化データ・出典の注記）", () => {
  assert.equal(GUIDE_LIST.length, 7);
  const index = renderGuidesIndex({ origin });
  for (const g of GUIDE_LIST) assert.match(index, new RegExp(`href="/guides/${g.slug}"`));
  for (const g of GUIDE_LIST) {
    const html = renderGuide(g.slug, { origin });
    assert.match(html, new RegExp(`<link rel="canonical" href="${origin}/guides/${g.slug}">`));
    assert.match(html, /"@type":"Article"/);
    assert.match(html, /"@type":"BreadcrumbList"/);
    assert.match(html, /EagleEye 調べ（/);
    assert.match(html, /アップデートで変わることがあります/);
    assert.doesNotMatch(html, /総戦力/);
    assert.doesNotMatch(html, /勝てます|必ず勝/, "勝敗を言い切らない");
  }
  assert.equal(renderGuide("nope", { origin }), null);
});

test("サイトマップに入り、robots で止めない", () => {
  const map = renderSitemapXml(origin, []);
  for (const p of GUIDE_PATHS) assert.match(map, new RegExp(`<loc>${origin}${p}</loc>`));
  const rules = renderRobotsTxt(origin).split("\n").filter(l => l.startsWith("Disallow: ")).map(l => l.slice(10));
  const blocked = p => rules.some(r => r.endsWith("$") ? p === r.slice(0, -1) : p.startsWith(r));
  for (const p of GUIDE_PATHS) assert.equal(blocked(p), false, p);
});

test("トップページ（ログインなし）とすべてのページの下から、読み物に1クリックで行ける（AdSense の審査向け・2026-11-19）", async () => {
  const worker = (await import("../src/index.js")).default;
  const res = await worker.fetch(new Request("https://eagleeye-ks.com/", { headers: { "user-agent": "Mozilla/5.0" } }), { EAGLEEYE_SESSION_SECRET: "x".repeat(40) }, { waitUntil() {}, passThroughOnException() {} });
  const html = await res.text();
  for (const g of GUIDE_LIST) assert.ok(html.includes(`href="/guides/${g.slug}"`), g.slug);
  assert.match(html, /<a href="\/guides">イベントの基本<\/a><a href="\/reports">データレポート<\/a>/, "共通のフッター");
});

test("2026-12-02 に足した3本：日本語版だけ（英語版・hreflang なし）、公開日は記事ごと、今のシーズンへのリンク", async () => {
  const { renderGuide, renderGuidesIndex } = await import("../src/guides.js");
  const { GUIDE_SLUGS_EN, GUIDE_PATHS } = await import("../src/guides-paths.js");
  const { hasEnglish } = await import("../src/i18n.js");
  for (const slug of ["mystic-trial", "bear-hunt", "rally-garrison"]) {
    assert.ok(GUIDE_PATHS.includes("/guides/" + slug));
    assert.ok(!GUIDE_SLUGS_EN.includes(slug));
    assert.equal(hasEnglish("/guides/" + slug), false);
    assert.equal(renderGuide(slug, { lang: "en" }), null);
    const html = renderGuide(slug, { origin: "https://eagleeye-ks.com" });
    assert.match(html, /2026-12-02 公開・EagleEye/);
    assert.match(html, /"datePublished":"2026-12-02"/);
    assert.doesNotMatch(html, /hreflang/);
    assert.doesNotMatch(html, /\/kvk\/s\d+"/, "シーズン番号を決め打ちしない");
  }
  assert.ok(hasEnglish("/guides/kvk"));
  assert.match(renderGuide("kvk", { origin: "https://x" }), /2026-11-19 公開/);
  assert.match(renderGuidesIndex({ origin: "https://x" }), /href="\/guides\/bear-hunt"/);
});

test("王国ページの見方（王国1524の例）：日本語版だけ・関係ページへのリンク・言い切り", async () => {
  const { renderGuide } = await import("../src/guides.js");
  const html = renderGuide("read-your-kingdom", { origin: "https://eagleeye-ks.com" });
  for (const href of ["/k/1524", "/kingdoms", "/guides/mystic-trial", "/reports/mystic-top-vs-top10-2026-12", "/reports/power-growth-breakdown-2026-12", "/pet-catalog", "/master-catalog", "/kvk/matchups"]) assert.ok(html.includes(`href="${href}"`), href);
  assert.match(html, /開設295〜355日の272王国/);
  assert.doesNotMatch(html, /とする解説|意見が分かれ|と考えられます|確かめてください/);
  assert.equal(renderGuide("read-your-kingdom", { lang: "en" }), null);
});
