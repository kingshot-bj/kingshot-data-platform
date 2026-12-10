// 2026-12-10 主人「重複しないようにして」：同じ人が同じ領主IDで何度申請しても、未処理の申請は1件だけ。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createOwnershipSupportRequest } from "../src/user-player-link.js";

function fakeDb() {
  const rows = [];
  const db = {
    rows,
    prepare(sql) {
      let args = [];
      const st = {
        bind(...a) { args = a; return st; },
        async first() {
          if (/FROM user_player_link_support_requests WHERE requester_user_id = \? AND governor_id = \?/.test(sql)) {
            return rows.filter(r => r.requester_user_id === args[0] && r.governor_id === args[1] && ["OPEN", "UNDER_REVIEW"].includes(r.status)).sort((a, b) => a.created_at - b.created_at)[0] || null;
          }
          if (/FROM user_player_link_support_requests WHERE request_id = \?/.test(sql)) return rows.find(r => r.request_id === args[0]) || null;
          return null;
        },
        async run() {
          if (/INSERT INTO user_player_link_support_requests/.test(sql)) {
            const [request_id, requester_user_id, governor_id, conflicting_user_id, discord_support_url, note, created_at] = args;
            rows.push({ request_id, requester_user_id, governor_id, conflicting_user_id, status: "OPEN", discord_support_url, note, created_at });
          }
          return { meta: { changes: 1 } };
        },
        async all() { return { results: [] }; }
      };
      return st;
    }
  };
  return db;
}

test("同じ申請者・同じ領主IDの未処理申請は増えない", async () => {
  const db = fakeDb();
  const a = await createOwnershipSupportRequest(db, { requesterUserId: "u1", governorId: "368054582", conflictingUserId: "u0" });
  const b = await createOwnershipSupportRequest(db, { requesterUserId: "u1", governorId: "368054582", conflictingUserId: "u0" });
  assert.equal(db.rows.length, 1);
  assert.equal(a.request_id, b.request_id);
  await createOwnershipSupportRequest(db, { requesterUserId: "u2", governorId: "368054582" });
  assert.equal(db.rows.length, 2, "別の人の申請は別に作る");
  db.rows[0].status = "REJECTED";
  await createOwnershipSupportRequest(db, { requesterUserId: "u1", governorId: "368054582" });
  assert.equal(db.rows.length, 3, "処理済みのあとなら新しく申請できる");
});

test("一覧は重複をまとめ、処理すると重複も一緒に閉じる", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const api = index.slice(index.indexOf("async function handleOwnerPlayerLinkSupportApi("), index.indexOf("async function handleMyAdvancedApi("));
  assert.match(api, /row\.requester_user_id \+ "\|" \+ row\.governor_id/);
  assert.match(api, /await closeDuplicates\("REJECTED"\)/);
  assert.match(api, /await closeDuplicates\("RESOLVED"\)/);
  assert.match(api, /WHERE requester_user_id=\? AND governor_id=\? AND request_id<>\? AND status IN \('OPEN','UNDER_REVIEW'\)/);
});

test("申請した日時（日本時間）と、重複があれば最後に押した日時を出す", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const start = index.indexOf("async function renderOwnerPlayerLinkSupportPage(");
  const fn = index.slice(start, index.indexOf("async function handleOwnerDiscordDiagnosticsApi(", start));
  const script = fn.slice(fn.indexOf("<script>") + 8, fn.lastIndexOf("</script>"));
  const when = new Function(script.slice(script.indexOf(" function when("), script.indexOf(" async function load")) + "; return when;")();
  assert.equal(when(Date.UTC(2026, 11, 10, 8, 11) / 1000), "2026/12/10 17:11");
  assert.equal(when(null), "-");
  assert.match(script, /申請した日時/);
  assert.match(script, /最後に押したのは/);
  assert.match(index, /first\.last_created_at = Math\.max\(/);
});
