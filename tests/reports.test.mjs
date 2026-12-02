// 2026-11-16：AdSense 対応。EagleEye のデータから分かったことをまとめた読み物（データレポート）。攻略記事ではない。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { REPORTS, REPORT_PATHS_FROM_REPORTS, renderReport, renderReportsIndex, KVK_S23, COHORT } from "../src/reports.js";
import { REPORT_PATHS } from "../src/reports-paths.js";
import { renderSitemapXml } from "../src/public-pages.js";
import { renderVisitorHome } from "../src/home-visitor.js";

test("4本・URL の一覧はサイトマップ用と一致", () => {
  assert.equal(REPORTS.length, 9);
  assert.deepEqual([...REPORT_PATHS], [...REPORT_PATHS_FROM_REPORTS]);
  const xml = renderSitemapXml("https://eagleeye-ks.com", [1]);
  for (const p of REPORT_PATHS) assert.ok(xml.includes(`<loc>https://eagleeye-ks.com${p}</loc>`), p);
});

test("各レポート：canonical・Article の構造化データ・出典と注意書き・勝敗を予想しない・総力を強さとして書かない", () => {
  for (const r of REPORTS) {
    const html = renderReport(r.slug, { origin: "https://eagleeye-ks.com" });
    assert.match(html, new RegExp(`<link rel="canonical" href="https://eagleeye-ks\\.com/reports/${r.slug}">`));
    assert.match(html, /"@type":"Article"/);
    assert.match(html, /キングショットの非公式サービス/);
    assert.match(html, /EagleEye の全2,650王国の集計|EagleEye が集めたゲーム内の公開データ|EagleEye の KvK シーズン24の組み合わせと全王国の集計/);
    assert.doesNotMatch(html, /勝利予想|勝つのは|有利|総力が強い|強い王国ランキング/);
    assert.ok(html.replace(/<[^>]+>/g, "").length > 1200, r.slug + "：中身のある長さ");
  }
  assert.equal(renderReport("nope"), null);
});

test("数字：KvK と開設時期をそろえた比較の中身", () => {
  assert.equal(KVK_S23.powerLeaderAlsoMystic + KVK_S23.powerLeaderBehind, KVK_S23.decided);
  assert.equal(KVK_S23.decided + KVK_S23.even, KVK_S23.pairs);
  const kvk = renderReport("kvk-s23-matchups");
  assert.match(kvk, /総力が大きい方が秘境の試練でも上だった組は、半分に届きませんでした<\/b>（44\.8%）/);
  const pv = renderReport("power-vs-mystic-2026-11");
  assert.match(pv, new RegExp(`${COHORT.mysticTop10PowerBelowMedian}王国は、総力が下半分`));
  assert.match(pv, /<a href="\/k\/67">王国67<\/a>/);
});

test("一覧ページとトップ・王国一覧からのリンク", () => {
  const idx = renderReportsIndex({ origin: "" });
  for (const r of REPORTS) assert.ok(idx.includes(`href="/reports/${r.slug}"`));
  const home = renderVisitorHome({ origin: "" });
  assert.match(home, /<h2>データレポート<\/h2>/);
  const src = readFileSync(new URL("../src/public-pages.js", import.meta.url), "utf8");
  assert.match(src, /<a href="\/reports">データレポート<\/a> にまとめています/);
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /if \(url\.pathname === "\/reports"\) return await servePublicCached/);
});

test("一覧ページにも各レポートの主な結論を載せる（一覧だけ見ても中身が分かる）", () => {
  const idx = renderReportsIndex({ origin: "" });
  for (const r of REPORTS) {
    assert.ok(r.findings?.length >= 2, r.slug);
    for (const f of r.findings) assert.ok(idx.includes(f.replace(/&/g, "&amp;")), f);
  }
  assert.match(idx, /総力が大きい方が秘境の試練でも上だった組は44\.8%/);
});

test("2026-12-02 のレポート2本：公開日・データの注記は記事ごと、数字は表と本文で同じ", () => {
  for (const slug of ["power-growth-breakdown-2026-12", "alliance-concentration-2026-12"]) {
    const html = renderReport(slug, { origin: "https://eagleeye-ks.com" });
    assert.match(html, /2026-12-02 公開・EagleEye/);
    assert.match(html, /"datePublished":"2026-12-02"/);
    assert.match(html, /EagleEye の全2,650王国の集計（2026-12-02 時点）/);
    assert.match(html, /強さとそのまま比例しません/);
  }
  assert.match(renderReport("kvk-s23-matchups", { origin: "https://x" }), /2026-11-16 公開/);
  const html = renderReport("power-growth-breakdown-2026-12", { origin: "https://x" });
  assert.match(html, /兵士戦力がいちばん伸びた王国が81\.3%/);
  assert.match(html, /2,148王国中1,367王国・63\.6%/);
});

test("2026-12-02 のレポート（2）：KvK S24・1位と上位10人・6種類の関係の数字", async () => {
  const { KVK_S24, MYSTIC_TOP_GAP, MYSTIC_PAIRS, MYSTIC_SPREAD } = await import("../src/reports.js");
  assert.equal(KVK_S24.compared + KVK_S24.noData, KVK_S24.pairs);
  assert.equal(KVK_S24.powerLeaderAlsoMystic + KVK_S24.powerLeaderBehind + KVK_S24.powerTie, KVK_S24.decided);
  assert.equal(MYSTIC_TOP_GAP.length, 6);
  assert.equal(MYSTIC_PAIRS.length, 15);
  assert.equal(Object.values(MYSTIC_SPREAD.best).reduce((a, b) => a + b, 0), MYSTIC_SPREAD.n);
  const html = renderReport("kvk-s24-matchups", { origin: "https://x" });
  assert.match(html, /1\.38倍から1\.22倍/);
  assert.match(html, /43\.6%/);
});
