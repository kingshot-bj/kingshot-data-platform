// ランキングの差分：uid・aid が D1 に "56551212.0" の形で入っていても、同じ値なら「変わった」にしない（2026-12-12）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getKingdomRankingChanges } from "../src/ranking-store.js";

function fakeDb(rows) {
  return { prepare: () => { const s = { bind: () => s, all: async () => ({ results: rows }) }; return s; } };
}

const stored = [
  { kid: 1530, board: "coliseum", target_type: "PLAYER", target_id: "222985116", rank: 1, score: 10698, uid: "56551212.0", governor_id: "222985116", nick_name: "Fafal", aid: null, abbr: null, name: null },
  { kid: 1530, board: "coliseum", target_type: "PLAYER", target_id: "225245511", rank: 2, score: 10688, uid: "56512973.0", governor_id: "225245511", nick_name: "Festive Equa", aid: "153900018.0", abbr: null, name: null }
];

test("保存済みの .0 付きの uid・aid と、新しく取った数値は同じと見なす", async () => {
  const entries = [
    { governor_id: 222985116, uid: 56551212, score: 10698, nick_name: "Fafal" },
    { governor_id: 225245511, uid: 56512973, aid: 153900018, score: 10688, nick_name: "Festive Equa" }
  ];
  const out = await getKingdomRankingChanges(fakeDb(stored), { kid: 1530, board: "coliseum", entries, observedAt: 1 });
  assert.equal(out.changedEntries.length, 0);
  assert.equal(out.rankingChanges.length, 0);
});

test("本当に変わった行（スコア・同盟）は今までどおり「変わった」にする", async () => {
  const entries = [
    { governor_id: 222985116, uid: 56551212, score: 10700, nick_name: "Fafal" },
    { governor_id: 225245511, uid: 56512973, aid: 153900099, score: 10688, nick_name: "Festive Equa" }
  ];
  const out = await getKingdomRankingChanges(fakeDb(stored), { kid: 1530, board: "coliseum", entries, observedAt: 1 });
  assert.equal(out.changedEntries.length, 2);
});
