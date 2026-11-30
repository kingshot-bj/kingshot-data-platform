import test from "node:test";
import assert from "node:assert/strict";
import { a8Banner } from "../src/a8-banner.js";
import { renderVisitorHome } from "../src/home-visitor.js";
import { renderGoldCalculatorPage } from "../src/gold-calculator.js";
import { renderGoldTechPage } from "../src/gold-tech.js";
import { renderHeroShardPage } from "../src/hero-shards.js";

test("banner markup matches the A8.net code (250x250, tracking pixel, sponsored link)", () => {
  const h = a8Banner();
  assert.ok(h.includes('href="https://px.a8.net/svt/ejp?a8mat=4BGXIP+53YYPE+50+54TT1D"'));
  assert.ok(h.includes('width="250" height="250"'));
  assert.ok(h.includes("bgt?aid=261130417309&amp;wid=001&amp;eno=01&amp;mid=s00000000018031044000&amp;mc=1"));
  assert.ok(h.includes('www10.a8.net/0.gif?a8mat=4BGXIP+53YYPE+50+54TT1D'));
  assert.match(h, /rel="nofollow sponsored/);
  assert.ok(h.includes(">PR<"));
});

test("DMM banner (100x60) is in the same frame with its tracking pixel", () => {
  const h = a8Banner();
  assert.ok(h.includes('href="https://px.a8.net/svt/ejp?a8mat=4BGXIM+DML78Y+1WP2+6H729"'));
  assert.ok(h.includes('width="100" height="60"'));
  assert.ok(h.includes("bgt?aid=261130414824&amp;wid=001&amp;eno=01&amp;mid=s00000008903001088000&amp;mc=1"));
  assert.ok(h.includes("www17.a8.net/0.gif?a8mat=4BGXIM+DML78Y+1WP2+6H729"));
});

test("banner is on the Japanese home page, not the English one", () => {
  assert.ok(renderVisitorHome({ origin: "https://x.test" }).includes("a8-banner"));
  assert.ok(!renderVisitorHome({ origin: "https://x.test", lang: "en" }).includes("a8-banner"));
});

test("banner is on the main tool pages", () => {
  for (const html of [renderGoldCalculatorPage({ origin: "https://x.test" }), renderGoldTechPage({ origin: "https://x.test" }), renderHeroShardPage({ origin: "https://x.test" })])
    assert.ok(html.includes("a8-banner"));
});
