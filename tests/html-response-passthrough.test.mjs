import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

function extract(name) {
  const start = index.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name + " exists");
  let depth = 0, i = index.indexOf("{", start);
  for (let j = i; j < index.length; j++) {
    if (index[j] === "{") depth++;
    else if (index[j] === "}" && --depth === 0) return index.slice(start, j + 1);
  }
  throw new Error("unterminated " + name);
}

test("eagleEyeHtmlResponse passes a Response through instead of crashing", () => {
  const body = extract("eagleEyeHtmlResponse");
  const fn = new Function("Response", "injectAdsense", "enhanceSeo", "applyEagleEyeTheme",
    body + "; return eagleEyeHtmlResponse;")(Response, () => { throw new Error("must not theme a Response"); }, x => x, x => x);
  const denied = new Response('{"ok":false,"error":"UNAUTHORIZED"}', { status: 401 });
  assert.equal(fn(denied), denied);
  // 二重に包まれても同じ Response のまま（オーナー所有権サポート画面の作り）。
  assert.equal(fn(fn(denied)), denied);
});

test("owner player-link-support page is routed through the passthrough", () => {
  assert.match(index, /url\.pathname === "\/owner\/player-link-support"\) return eagleEyeHtmlResponse\(await renderOwnerPlayerLinkSupportPage\(request, env\)\)/);
  assert.match(extract("renderOwnerPlayerLinkSupportPage"), /return eagleEyeHtmlResponse\(/);
});

test("owner player-link-support page script parses (it used to stop at 読み込み中…)", () => {
  const fn = extract("renderOwnerPlayerLinkSupportPage");
  const script = fn.slice(fn.indexOf("<script>") + 8, fn.lastIndexOf("</script>"));
  assert.doesNotMatch(script, /\$\{/, "no template substitutions expected");
  assert.doesNotThrow(() => new Function(script), "inline script must be valid JS");
  assert.doesNotMatch(script, /onclick=/, "buttons use data attributes, not inline onclick strings");
  assert.match(script, /data-act='VERIFY_TRANSFER'/);
  assert.match(script, /data-act='REJECT'/);
});

test("owner player-link-support shows Discord names and links the Discord ID", () => {
  const api = extract("handleOwnerPlayerLinkSupportApi");
  for (const col of ["requester_username", "requester_global_name", "conflicting_username", "conflicting_global_name"]) assert.match(api, new RegExp("AS " + col));
  const fn = extract("renderOwnerPlayerLinkSupportPage");
  const script = fn.slice(fn.indexOf("<script>") + 8, fn.lastIndexOf("</script>"));
  const who = new Function(script.slice(script.indexOf("const esc="), script.indexOf("async function load")) + "; return who;")();
  const html = who("1403315983871115354", "BJ<b>", "bj_cat");
  assert.match(html, /href='https:\/\/discord\.com\/users\/1403315983871115354'/);
  assert.match(html, /BJ&lt;b&gt; @bj_cat/, "names are escaped");
  assert.doesNotMatch(who("google:123", "G", null), /discord\.com/);
  assert.match(who("google:123", "G", null), /Googleログイン/);
});
