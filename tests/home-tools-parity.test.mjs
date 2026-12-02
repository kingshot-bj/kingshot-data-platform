// ホームのツール一覧：ログインしていない人用（home-visitor.js）とログイン中用（index.js）で、
// 載せるツールをそろえる。2026-12-02：ペット・マスターのカタログがログイン中のホームに出ていなかった。
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("ログイン中のホームにも、ログインしていない人用と同じツールが並ぶ", () => {
  const visitor = readFileSync(new URL("../src/home-visitor.js", import.meta.url), "utf8");
  const list = visitor.slice(visitor.indexOf("const TOOLS = ["), visitor.indexOf("];", visitor.indexOf("const TOOLS = [")));
  const hrefs = [...list.matchAll(/\["(\/[^"]+)"/g)].map(m => m[1]);
  assert.ok(hrefs.length >= 8, "visitor tools parsed");
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const start = index.indexOf('<section class="ee-home-tools" id="tools"');
  const member = index.slice(start, index.indexOf("</section>", start));
  for (const href of hrefs) assert.ok(member.includes(`<a href="${href}">`), `ログイン中のホームに ${href} が無い`);
});

test("ツールの名前も、ログイン中とログインしていない人用でそろえる", () => {
  const visitor = readFileSync(new URL("../src/home-visitor.js", import.meta.url), "utf8");
  const list = visitor.slice(visitor.indexOf("const TOOLS = ["), visitor.indexOf("];", visitor.indexOf("const TOOLS = [")));
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const start = index.indexOf('<section class="ee-home-tools" id="tools"');
  const member = index.slice(start, index.indexOf("</section>", start));
  for (const [, href, name] of list.matchAll(/\["(\/[^"]+)", "[^"]*", "([^"]+)"/g)) {
    assert.ok(member.includes(`<a href="${href}"><h3 class="ee-h"><b>${name}</b>`), `${href} の名前が「${name}」になっていない`);
  }
});
