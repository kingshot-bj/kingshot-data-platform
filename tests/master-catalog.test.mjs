import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MASTERS, renderMasterCatalogPage, masterArrival } from "../src/master-catalog.js";
import { renderSitemapXml } from "../src/public-pages.js";

test("マスターカタログ：10人・各5スキル（最初が専門）・来る時期はタイムラインから", () => {
  assert.equal(MASTERS.length, 10);
  assert.deepEqual(MASTERS.map(m => m.en), ["Valora", "Pan", "Roman", "Cassia", "Guinevere", "Wilson", "Aena", "Isnor", "Olander", "Catherine"]);
  for (const m of MASTERS) {
    assert.equal(m.skills.length, 5, m.en);
    assert.ok(m.skills[0].expertise && m.skills.slice(1).every(s => !s.expertise), m.en);
    assert.ok(masterArrival(m.name), m.en + " の来る時期");
  }
  assert.equal(masterArrival("ヴァローラ"), "開設95〜115日ごろ");
  assert.equal(masterArrival("カシア"), "開設155日ごろ");
  assert.equal(masterArrival("イスノール"), "開設281日ごろ");
  assert.match(masterArrival("キャサリン"), /2026年11月9日から/);
});

test("マスターカタログの画面：canonical・構造化データ・言い切り・「EagleEye 調べ」だけで出典の細かい説明はしない", () => {
  const html = renderMasterCatalogPage({ origin: "https://eagleeye-ks.com" });
  assert.match(html, /<link rel="canonical" href="https:\/\/eagleeye-ks\.com\/master-catalog">/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /最初に来るのは必ずヴァローラ/);
  assert.match(html, /EagleEye 調べ（2026-12-02 時点）/);
  assert.doesNotMatch(html, /kingshotmastery|攻略サイト|読み比べ/);
  for (const m of MASTERS) assert.ok(html.includes(`id="${m.en.toLowerCase()}"`), m.en);
  assert.doesNotMatch(html, /とする解説|意見が分かれ|と考えられます|攻略サイトによって/);
  assert.doesNotMatch(html, /確かめてください/);
});

test("ルート・サイトマップ・ホーム", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /url\.pathname === "\/master-catalog"\) return await servePublicCached/);
  assert.match(renderSitemapXml("https://x", [1]), /<loc>https:\/\/x\/master-catalog<\/loc>/);
  assert.match(readFileSync(new URL("../src/home-visitor.js", import.meta.url), "utf8"), /"\/master-catalog", "🎓", "マスターカタログ"/);
});
