// MightPulse の更新のお知らせ（Discord → D1 → GitHub Actions）。本物の SQLite に migration 0079 を当てて確かめる。
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { readMightPulseUpdates, dispatchMightPulseUpdates, mightPulseMessageText, listMightPulseUpdates } from "../src/mightpulse-updates.js";

function d1() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../migrations/0079_mightpulse_updates.sql", import.meta.url), "utf8"));
  const prep = sql => { const s = db.prepare(sql); let a = []; const o = { bind: (...x) => { a = x; return o; }, first: async () => s.get(...a) ?? null, all: async () => ({ results: s.all(...a) }), run: async () => { const r = s.run(...a); return { meta: { changes: r.changes } }; } }; return o; };
  return { prepare: prep };
}
const resp = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });

test("チャンネルを名前で探し、投稿を保存して、カーソルを進める", async () => {
  const env = { DB: d1(), DISCORD_BOT_TOKEN: "x", DISCORD_SUPPORT_GUILD_ID: "123456789012345678" };
  const calls = [];
  const fetchImpl = async url => {
    calls.push(url);
    if (url.includes("/guilds/")) return resp(200, [{ id: "111111111111111111", type: 0, name: "ギフコ" }, { id: "222222222222222222", type: 0, name: "マイトパルスupdate情報" }]);
    return resp(200, [{ id: "900000000000000002", type: 0, content: "Power stats are now available", timestamp: "2026-12-18T00:00:00Z" }, { id: "900000000000000001", type: 12, content: "followed" }]);
  };
  const r = await readMightPulseUpdates(env, { fetchImpl, now: 1000 });
  assert.equal(r.saved, 1);
  assert.match(calls[1], /channels\/222222222222222222\/messages\?limit=20$/);
  await readMightPulseUpdates(env, { fetchImpl, now: 1001 });
  assert.match(calls.at(-1), /after=900000000000000002/);
  assert.equal(calls.filter(u => u.includes("/guilds/")).length, 1, "チャンネルは覚えておく");
  assert.equal((await listMightPulseUpdates(env.DB))[0].content, "Power stats are now available");
});

test("本文が空なら（MESSAGE CONTENT INTENT がオフ）保存もカーソルも進めない", async () => {
  const env = { DB: d1(), DISCORD_BOT_TOKEN: "x", MIGHTPULSE_UPDATES_CHANNEL_ID: "222222222222222222" };
  const r = await readMightPulseUpdates(env, { fetchImpl: async () => resp(200, [{ id: "900000000000000003", type: 0, content: "" }]), now: 1 });
  assert.equal(r.noContent, true);
  assert.equal((await listMightPulseUpdates(env.DB)).length, 0);
});

test("フォローの転送（message_snapshots）や埋め込みの文も取る", () => {
  const t = mightPulseMessageText({ content: "", embeds: [{ title: "v1.4", description: "New endpoint" }], message_snapshots: [{ message: { content: "GET /v1/players/{id}/stats" } }] });
  assert.match(t, /v1\.4/); assert.match(t, /New endpoint/); assert.match(t, /players/);
});

test("まだ渡していない投稿を Actions に渡す・失敗したら次の回にもう一度", async () => {
  const env = { DB: d1(), DISCORD_BOT_TOKEN: "x", MIGHTPULSE_UPDATES_CHANNEL_ID: "222222222222222222" };
  await readMightPulseUpdates(env, { fetchImpl: async () => resp(200, [{ id: "900000000000000005", type: 0, content: "hello" }]), now: 1 });
  assert.deepEqual(await dispatchMightPulseUpdates(env, { fetchImpl: async () => resp(204) }), { skipped: "NO_GITHUB_TOKEN" });
  env.SOCIAL_GITHUB_DISPATCH_TOKEN = "t";
  let sent = null;
  assert.equal((await dispatchMightPulseUpdates(env, { fetchImpl: async () => resp(500), now: 2 })).sent, 0);
  const r = await dispatchMightPulseUpdates(env, { fetchImpl: async (url, init) => { sent = { url, body: JSON.parse(init.body) }; return resp(204); }, now: 3 });
  assert.equal(r.sent, 1);
  assert.match(sent.url, /workflows\/mightpulse-update\.yml\/dispatches$/);
  assert.deepEqual(sent.body.inputs.text, "hello");
  assert.equal((await dispatchMightPulseUpdates(env, { fetchImpl: async () => resp(204), now: 4 })).pending, 0, "二度は渡さない");
});

test("Actions：投稿の文はシェルに直接埋め込まない・Claude は PR まで", () => {
  const y = readFileSync(new URL("../.github/workflows/mightpulse-update.yml", import.meta.url), "utf8");
  assert.doesNotMatch(y.split("run: |")[1].split("- uses:")[0], /\$\{\{\s*inputs\./);
  assert.match(y, /マージはしない/);
  const src = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(src, /runMightPulseUpdates\(env\)/);
});

test("説明ページ：初回は記録だけ・変わったら差分をお知らせとして積む・6時間おき", async () => {
  const { checkMightPulseDocs, docsSentences } = await import("../src/mightpulse-updates.js");
  const env = { DB: d1() };
  const base = Array.from({ length: 60 }, (_, i) => `<p>Line number ${i} about the API.</p>`).join("");
  let html = `<html><script>var x=1</script>${base}</html>`;
  const fetchImpl = async () => ({ ok: true, status: 200, text: async () => html });
  assert.equal(docsSentences(html).some(x => x.includes("var x")), false);
  assert.equal((await checkMightPulseDocs(env, { fetchImpl, now: 1000 })).baseline, true);
  assert.equal((await checkMightPulseDocs(env, { fetchImpl, now: 2000 })).skipped, "NOT_YET");
  assert.equal((await checkMightPulseDocs(env, { fetchImpl, now: 1000 + 6 * 3600 })).changed, false);
  html = `<html>${base}<p>Popularity is in include=base.</p></html>`;
  const r = await checkMightPulseDocs(env, { fetchImpl, now: 1000 + 12 * 3600 });
  assert.deepEqual([r.changed, r.added, r.removed], [true, 1, 0]);
  const rows = await listMightPulseUpdates(env.DB);
  assert.match(rows[0].message_id, /^docs-/);
  assert.match(rows[0].content, /\+ Popularity is in include=base\./);
  // 壊れたページでは「全部消えた」と言わない
  html = "<html>error</html>";
  assert.equal((await checkMightPulseDocs(env, { fetchImpl, now: 1000 + 18 * 3600 })).skipped, "TOO_SHORT");
});
