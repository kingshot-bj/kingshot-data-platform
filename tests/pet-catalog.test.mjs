import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PETS, renderPetCatalogPage, petGeneration } from "../src/pet-catalog.js";
import { renderSitemapXml } from "../src/public-pages.js";

test("ペットカタログ：14匹・世代ごとの最大レベル・解放日はタイムラインから", () => {
  assert.equal(PETS.length, 14);
  assert.deepEqual([...new Set(PETS.map(p => p.gen))], [1, 2, 3, 4, 5, 6, 7]);
  const maxByGen = Object.fromEntries(PETS.map(p => [p.name, p.maxLevel]));
  assert.equal(maxByGen["グレイウルフ"], 50);
  assert.equal(maxByGen["オオヤマネコ"], 60);
  assert.equal(maxByGen["ライオン"], 80);
  assert.ok(PETS.filter(p => p.gen >= 4).every(p => p.maxLevel === 100 && p.maxSkill === 10 && p.duration === "2時間" && p.cooldown === 20));
  assert.deepEqual(petGeneration(1), { from: 55, to: 55 });
  assert.deepEqual(petGeneration(7), { from: 440, to: 449 });
});

test("ペットカタログの画面：canonical・構造化データ・出典の注記・言い切り（他人任せの言い方なし）", () => {
  const html = renderPetCatalogPage({ origin: "https://eagleeye-ks.com" });
  assert.match(html, /<link rel="canonical" href="https:\/\/eagleeye-ks\.com\/pet-catalog">/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /EagleEye 調べ（2026-12-02 時点）/);
  assert.doesNotMatch(html, /kingshotmastery|攻略サイト|読み比べ/);
  assert.match(html, /ライオンはヘラジカが Lv15、巨大蛮牛はジャイアントライノが Lv30/);
  for (const p of PETS) assert.ok(html.includes(p.name), p.name);
  assert.doesNotMatch(html, /とする解説|意見が分かれ|と考えられます|攻略サイトによって/);
  assert.doesNotMatch(html, /確かめてください/);
});

test("ルート・サイトマップ・ホームのツール", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /url\.pathname === "\/pet-catalog"\) return await servePublicCached/);
  assert.match(renderSitemapXml("https://x", [1]), /<loc>https:\/\/x\/pet-catalog<\/loc>/);
  assert.match(readFileSync(new URL("../src/home-visitor.js", import.meta.url), "utf8"), /"\/pet-catalog", "🐾", "ペットカタログ"/);
});

test("ペットカタログ：ゲーム内の名前・画像（無いペットは足跡の印）・画像の権利の注記", async () => {
  const { existsSync } = await import("node:fs");
  const names = PETS.map(p => p.name);
  for (const n of ["オオヤマネコ", "オックス", "ヘラジカ", "巨大蛮牛", "巨大ヘラジカ", "巨大黒豹", "巨大白獅子", "巨大戦象", "巨大ウォーベアー"]) assert.ok(names.includes(n), n);
  const html = renderPetCatalogPage({ origin: "https://eagleeye-ks.com" });
  assert.doesNotMatch(html, /リンクス|マイティバイソン|グレートムース|アイアンクラッド|リーガル|アルファブラック/);
  const withIcon = PETS.filter(p => p.icon);
  assert.equal(withIcon.length, 13);
  for (const p of withIcon) {
    assert.ok(existsSync(new URL("../public" + p.icon, import.meta.url)), p.icon);
    assert.ok(html.includes(`hero-avatar-image" src="${p.icon}" alt="${p.name}"`), p.name);
  }
  assert.equal((html.match(/pet-avatar-none" aria-hidden/g) || []).length, 2, "第7世代（巨大ウォーベアー）はまだ画像なし（一覧と詳細で 1 回ずつ）");
  assert.match(html, /権利は Century Games に帰属/);
});

test("ペットカタログは英雄カタログと同じ形（共通の見た目・検索・世代の区切り・開くカード）", async () => {
  const { CATALOG_CSS } = await import("../src/hero-catalog-page.js");
  const html = renderPetCatalogPage({ origin: "https://eagleeye-ks.com" });
  assert.ok(html.includes(CATALOG_CSS), "英雄カタログと同じ CSS");
  for (const part of ['class="hero"', 'id="hero-search"', 'class="gen-head"', '<details class="hero-card">', 'class="skill-card"']) assert.ok(html.includes(part), part);
  assert.equal((html.match(/class="hero-item"/g) || []).length, 14);
  assert.match(html, /pet-rarity r-SSR">SSR</);
});

test("ペットの一覧：スマホでは 1 列・カードは短い一言（名前が細切れに折り返さない）", () => {
  const html = renderPetCatalogPage({ origin: "" });
  assert.match(html, /@media\(max-width:559px\)\{\.pet-list\{grid-template-columns:1fr\}/);
  assert.match(html, /<strong>ジャイアントライノ<\/strong><span class="pet-rarity r-SSR">SSR<\/span><\/span><small>攻撃力 \+10%<\/small>/);
  for (const p of PETS) assert.ok(html.includes(`<strong>${p.name}</strong>`), p.name);
});

test("スキルのレベル別：全ペットの段階数が最大スキル Lv と同じ・ゲーム画面の値と一致・確かめたスキル名だけ出す", async () => {
  const { PET_SKILL_LEVELS } = await import("../src/pet-skill-levels.js");
  const { levelTable } = await import("../src/pet-catalog.js");
  for (const p of PETS) {
    const slug = p.en.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    assert.equal(PET_SKILL_LEVELS[slug].length, p.maxSkill, p.name);
    assert.equal(PET_SKILL_LEVELS[slug].at(-1)[1], p.cooldown, `${p.name} の最大レベルのクールタイム`);
    assert.ok(levelTable(p).includes("スキルのレベル別"), p.name);
  }
  // 主人のゲーム画面（2026-12-02）と同じ値
  assert.equal(PET_SKILL_LEVELS["lynx"][3][0][0], 50);
  assert.equal(PET_SKILL_LEVELS["cheetah"][3][0][0], 350);
  assert.deepEqual(PET_SKILL_LEVELS["grizzly-bear"][4][0], [23, 3.5]);
  assert.deepEqual(PET_SKILL_LEVELS["great-moose"].map(r => r[0][0]), [60000, 70000, 80000, 90000, 100000, 110000, 120000, 130000, 140000, 150000]);
  assert.equal(PET_SKILL_LEVELS["great-moose"][5][2], 60, "Lv6 はペット Lv60 の突破で解放");
  const html = renderPetCatalogPage({ origin: "" });
  for (const name of ["心の癒し（最大 Lv6）", "鋭い嗅覚（最大 Lv7）", "恐怖の咆哮（最大 Lv8）", "ヘラジカアタック（最大 Lv10）"]) assert.ok(html.includes(name), name);
  assert.match(html, /集結の兵数 \+150,000/);
  assert.match(html, /<th>クールタイム<\/th>/, "オックス・ライオンはクールタイムの列が出る");
});
