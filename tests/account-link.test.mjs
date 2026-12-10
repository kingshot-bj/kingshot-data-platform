// 2026-12-10 主人「それでいこう」：Googleで作ったアカウントに Discord を連携する。
// その Discord で別アカウントがあれば止める（A案）。連携はあとから外せない。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { linkDiscordToGoogleUser, withAccountLinkBox, DISCORD_ID_TABLES, accountLinkResultPage } from "../src/account-link.js";

function fakeDb(users, extra = {}) {
  const writes = [];
  return {
    writes,
    prepare(sql) {
      let args = [];
      const st = {
        bind(...a) { args = a; return st; },
        async first() {
          if (/FROM users WHERE user_id = \?/.test(sql)) return users.find(u => u.user_id === args[0]) || null;
          if (/FROM users WHERE discord_id = \?/.test(sql)) return users.find(u => u.discord_id === args[0]) || null;
          return null;
        },
        async run() {
          writes.push({ sql, args });
          if (/^UPDATE users SET discord_id/.test(sql)) { const u = users.find(x => x.user_id === args[5] && x.discord_id === args[6]); if (u) { u.discord_id = args[0]; u.username = args[1]; } }
          if (extra.failTable && sql.includes(extra.failTable)) throw new Error("no such table");
          return { meta: { changes: 1 } };
        }
      };
      return st;
    }
  };
}
const DISCORD = { id: "1403315983871115354", username: "bj", global_name: "BJ", avatar: null };

test("仮IDを本物の Discord ID に置き換え、ユーザーのデータの表もすべて書き換える", async () => {
  const users = [{ user_id: "u1", discord_id: "google:999", status: "ACTIVE" }];
  const db = fakeDb(users);
  const r = await linkDiscordToGoogleUser(db, { userId: "u1", discordUser: DISCORD, now: 100 });
  assert.equal(r.ok, true);
  assert.equal(users[0].discord_id, DISCORD.id);
  for (const [table] of DISCORD_ID_TABLES) {
    const w = db.writes.find(x => x.sql.includes(`UPDATE OR IGNORE ${table} `));
    assert.ok(w, table);
    assert.deepEqual(w.args, [DISCORD.id, "google:999"]);
  }
  assert.ok(db.writes[0].sql.startsWith("UPDATE users"), "users を最初に書き換える");
});

test("その Discord で別アカウントがあれば、何も書き換えずに止める", async () => {
  const users = [{ user_id: "u1", discord_id: "google:999", status: "ACTIVE" }, { user_id: "u2", discord_id: DISCORD.id, status: "ACTIVE" }];
  const db = fakeDb(users);
  const r = await linkDiscordToGoogleUser(db, { userId: "u1", discordUser: DISCORD });
  assert.deepEqual(r, { ok: false, error: "DISCORD_ALREADY_USED" });
  assert.equal(db.writes.length, 0);
  assert.equal(users[0].discord_id, "google:999");
  assert.match(accountLinkResultPage(r.error), /すでに別のEagleEyeアカウント/);
});

test("すでに Discord の人・停止中の人・不正な Discord ID は連携しない", async () => {
  assert.equal((await linkDiscordToGoogleUser(fakeDb([{ user_id: "u1", discord_id: "1234567890123456", status: "ACTIVE" }]), { userId: "u1", discordUser: DISCORD })).error, "ALREADY_DISCORD");
  assert.equal((await linkDiscordToGoogleUser(fakeDb([{ user_id: "u1", discord_id: "google:1", status: "DISABLED" }]), { userId: "u1", discordUser: DISCORD })).error, "USER_NOT_ACTIVE");
  assert.equal((await linkDiscordToGoogleUser(fakeDb([{ user_id: "u1", discord_id: "google:1", status: "ACTIVE" }]), { userId: "u1", discordUser: { id: "google:2" } })).error, "INVALID_LINK_REQUEST");
});

test("まだ無い表があっても連携は止まらない", async () => {
  const users = [{ user_id: "u1", discord_id: "google:9", status: "ACTIVE" }];
  const r = await linkDiscordToGoogleUser(fakeDb(users, { failTable: "user_mission_daily" }), { userId: "u1", discordUser: DISCORD });
  assert.equal(r.ok, true);
});

test("マイKingShotの案内は Google の人だけ", () => {
  const html = '<h1 class="title">マイKingShot</h1>';
  assert.match(withAccountLinkBox(html, { discord_id: "google:1" }), /\/api\/auth\/discord\/link/);
  assert.equal(withAccountLinkBox(html, { discord_id: DISCORD.id }), html);
  const page = readFileSync(new URL("../src/my-player-page.js", import.meta.url), "utf8");
  assert.ok(page.includes('<h1 class="title">マイKingShot</h1>'), "差し込む目印がマイKingShotにある");
});

test("入口と戻り：本人のログイン中だけ、state に署名付きで載せた user_id と一致したときだけ連携する", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /url\.pathname === "\/api\/auth\/discord\/link"\) return await startDiscordLink\(request, env\)/);
  const start = index.slice(index.indexOf("async function startDiscordLink("), index.indexOf("async function startDiscordLogin("));
  assert.match(start, /isGooglePseudoId\(auth\.discord_id\)/);
  assert.match(start, /createStateToken\(config\.sessionSecret, "link\." \+ auth\.user_id\)/);
  const cb = index.slice(index.indexOf("async function handleDiscordCallback("), index.indexOf("async function handleDiscordCallback(") + 9000);
  assert.ok(cb.indexOf("verifyStateToken(state") < cb.indexOf("stateLinkUserId(state)"), "署名を確かめてから取り出す");
  assert.match(cb, /current\.user_id !== linkUserId/);
  assert.ok(cb.indexOf("linkDiscordToGoogleUser(") < cb.indexOf("upsertUser(env.DB"), "連携してから通常のログインへ");
  const google = readFileSync(new URL("../src/google-auth.js", import.meta.url), "utf8");
  assert.match(google, /CASE WHEN discord_id LIKE 'google:%' THEN \? ELSE username END/, "連携後は Google の名前で上書きしない");
});
