import test from "node:test";
import assert from "node:assert/strict";
import { currentKingdomAge, kingdomTimelineStatus, renderKingdomTimelineSection, KINGDOM_TIMELINE } from "../src/kingdom-timeline.js";
import { summarizeKingdomGrowth } from "../src/kingdom-growth-history.js";
import { renderPublicKingdomPage } from "../src/public-pages.js";

test("kingdom age is advanced by the days since it was recorded", () => {
  assert.equal(currentKingdomAge(100, 1000, 1000 + 3 * 86400 + 5), 103);
  assert.equal(currentKingdomAge(null, 1000), null);
  assert.equal(currentKingdomAge(0, 0, 999999), 0, "no record time: use the value as is");
});

test("timeline splits milestones into reached / in window / upcoming", () => {
  const s = kingdomTimelineStatus(200);
  assert.ok(s.reached.some(m => m.title.startsWith("第4世代 SSR英雄")), "190-200 is reached at day 200");
  assert.equal(s.upcoming[0].title, "戦争学院 T11");
  assert.equal(s.upcoming[0].daysLeft, 20);
  const w = kingdomTimelineStatus(275);
  assert.ok(w.inWindow.some(m => m.title.startsWith("第5世代 SSR英雄")));
  assert.equal(KINGDOM_TIMELINE.length, 23);
});

test("timeline section shows age, next unlocks with days left, and the source", () => {
  const html = renderKingdomTimelineSection(200, { kid: 1524 });
  assert.match(html, /開設200日目/);
  assert.match(html, /戦争学院 T11[\s\S]*あと20日/);
  assert.match(html, /Pandafather/);
  assert.match(html, /目安/);
});

test("growth summary records age_days; public page shows the timeline", () => {
  assert.equal(summarizeKingdomGrowth({ power: 1, age_days: "321.0" }).age_days, 321);
  const html = renderPublicKingdomPage(1524, { catalog: null, players: [], alliances: [], matchup: null, score: null, growth: null, age: 321 }, {});
  assert.match(html, /王国タイムライン/);
  assert.match(html, /開設321日目/);
  assert.match(html, /第6世代 SSR英雄[\s\S]*あと29日/);
});

test("マスターは10人が4回に分けて来る（カスティリャは最初の3人に入らない）・ペットの解放日は出典の幅", () => {
  const masters = KINGDOM_TIMELINE.filter(m => m.category === "master");
  assert.deepEqual(masters.map(m => [m.from, m.detail]), [[95, "ヴィラ・パーン・ローマン"], [155, "カスティリャ"], [197, "グウィン・ウィルソン"], [281, "エイナ・イスノ"]]);
  assert.ok(!KINGDOM_TIMELINE.some(m => m.category === "hero" && /マスター/.test(m.title)), "マスターを英雄に入れない");
  const pet = gen => KINGDOM_TIMELINE.find(m => m.category === "pet" && m.title === `第${gen}世代ペット`);
  assert.deepEqual([pet(2).from, pet(2).to], [72, 80]);
  assert.deepEqual([pet(7).from, pet(7).to], [440, 449]);
  assert.match(renderKingdomTimelineSection(160, { kid: 1 }), /カスティリャ/);
});
