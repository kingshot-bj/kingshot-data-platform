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
  assert.equal(maxByGen["リンクス"], 60);
  assert.equal(maxByGen["ライオン"], 80);
  assert.ok(PETS.filter(p => p.gen >= 4).every(p => p.maxLevel === 100 && p.maxSkill === 10 && p.duration === "2時間" && p.cooldown === 20));
  assert.deepEqual(petGeneration(1), { from: 55, to: 55 });
  assert.deepEqual(petGeneration(7), { from: 440, to: 449 });
});

test("ペットカタログの画面：canonical・構造化データ・出典の注記・言い切り（他人任せの言い方なし）", () => {
  const html = renderPetCatalogPage({ origin: "https://eagleeye-ks.com" });
  assert.match(html, /<link rel="canonical" href="https:\/\/eagleeye-ks\.com\/pet-catalog">/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /kingshotmastery\.com・kingshot\.net・kingshotguide\.org/);
  assert.match(html, /ライオンはムースが Lv15、マイティバイソンはジャイアントライノが Lv30/);
  for (const p of PETS) assert.ok(html.includes(p.name), p.name);
  assert.doesNotMatch(html, /とする解説|意見が分かれ|と考えられます|攻略サイトによって/);
  assert.equal((html.match(/確かめてください/g) || []).length, 1, "確かめては最後の注記の1回だけ");
});

test("ルート・サイトマップ・ホームのツール", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /url\.pathname === "\/pet-catalog"\) return await servePublicCached/);
  assert.match(renderSitemapXml("https://x", [1]), /<loc>https:\/\/x\/pet-catalog<\/loc>/);
  assert.match(readFileSync(new URL("../src/home-visitor.js", import.meta.url), "utf8"), /"\/pet-catalog", "🐾", "ペットカタログ"/);
});
