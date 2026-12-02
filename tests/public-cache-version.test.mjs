// 公開ページの一時保存：新しい版を出したら古いページを使わない・端末には短くしか覚えさせない。
// 2026-12-02：直したペットカタログが、デプロイ後も最大 6 時間古いまま見えていた。
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { publicCacheKeyUrl, BROWSER_CACHE_SECONDS, PUBLIC_CACHE_TTL } from "../src/public-pages.js";

test("一時保存の鍵に版が入る（版が変われば別の鍵）", () => {
  const a = publicCacheKeyUrl("https://eagleeye-ks.com/pet-catalog?x=1", "v1");
  const b = publicCacheKeyUrl("https://eagleeye-ks.com/pet-catalog?x=1", "v2");
  assert.notEqual(a, b);
  assert.match(a, /x=1/);
  assert.equal(publicCacheKeyUrl("https://eagleeye-ks.com/pet-catalog", ""), "https://eagleeye-ks.com/pet-catalog");
});

test("端末に覚えさせる時間はサーバー側より短い", () => {
  assert.ok(BROWSER_CACHE_SECONDS <= 600 && BROWSER_CACHE_SECONDS < PUBLIC_CACHE_TTL.static);
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /deployVersion = env\.CF_VERSION_METADATA\?\.id \|\| "";/);
  assert.match(index, /publicCacheKeyUrl\(request\.url, deployVersion\)/);
  assert.match(index, /Math\.min\(maxAge, BROWSER_CACHE_SECONDS\)/);
});
