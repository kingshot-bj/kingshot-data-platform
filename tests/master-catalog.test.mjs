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
  assert.equal(masterArrival("ヴィラ"), "開設95〜115日ごろ");
  assert.equal(masterArrival("カスティリャ"), "開設155日ごろ");
  assert.equal(masterArrival("イスノ"), "開設281日ごろ");
  assert.match(masterArrival("キャサリン"), /2026年11月9日から/);
});

test("マスターカタログの画面：canonical・構造化データ・言い切り・「EagleEye 調べ」だけで出典の細かい説明はしない", () => {
  const html = renderMasterCatalogPage({ origin: "https://eagleeye-ks.com" });
  assert.match(html, /<link rel="canonical" href="https:\/\/eagleeye-ks\.com\/master-catalog">/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /最初に来るのは必ずヴィラ/);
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

test("マスターカタログ：ゲーム内の名前・英雄カタログと同じ形・画像・能力とスキルのレベル別", async () => {
  const { CATALOG_CSS } = await import("../src/hero-catalog-page.js");
  const { MASTER_DATA } = await import("../src/master-data.js");
  const { existsSync } = await import("node:fs");
  assert.deepEqual(MASTERS.map(m => m.name), ["ヴィラ", "パーン", "ローマン", "カスティリャ", "グウィン", "ウィルソン", "エイナ", "イスノ", "オーランド", "キャサリン"]);
  const html = renderMasterCatalogPage({ origin: "https://eagleeye-ks.com" });
  assert.ok(html.includes(CATALOG_CSS));
  assert.equal((html.match(/class="hero-item"/g) || []).length, 10);
  for (const slug of ["valora", "pan", "roman", "cassia", "guinevere", "wilson", "aena", "isnor"]) {
    assert.ok(existsSync(new URL(`../public/assets/eagleeye/masters/${slug}.webp`, import.meta.url)), slug);
    assert.ok(html.includes(`src="/assets/eagleeye/masters/${slug}.webp"`), slug);
  }
  assert.doesNotMatch(html, /ヴァローラ|グィネヴィア|イスノール|アエナ|オランダー|カシア[^ス]/);
  // 主人のゲーム画面と同じ種類の能力（ヴィラ＝攻撃力だけ、パーン＝防御力だけ、カスティリャ＝殺傷力と HP）
  assert.deepEqual(MASTER_DATA.valora.stats.map(s => s[0]), ["Attack"]);
  assert.deepEqual(MASTER_DATA.pan.stats.map(s => s[0]), ["Defense"]);
  assert.deepEqual(MASTER_DATA.cassia.stats.map(s => s[0]), ["Lethality", "Health"]);
  for (const m of MASTERS) assert.equal(MASTER_DATA[m.en.toLowerCase()].skills.length, 5, m.en);
  assert.match(html, /部隊の攻撃力 \+15%/);
  assert.match(html, /レベル別（20段階）を見る/);
  assert.match(html, /顔見知り2/);
  assert.match(html, /権利は Century Games に帰属/);
});

test("10人の一覧の表：名前は折り返さない（2026-12-02 実機で「ウィル／ソン」のように折り返していた）", () => {
  const html = renderMasterCatalogPage({ origin: "" });
  assert.match(html, /\.guide \.mc-table th\{white-space:nowrap\}/);
});
