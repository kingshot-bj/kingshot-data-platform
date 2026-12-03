import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderNewsPage, isPlaceholderAnnouncement } from "../src/notification-badges.js";
import { renderSitemapXml } from "../src/public-pages.js";

const items = [
  { id: "1", title: "独自ドメインでの運用へ切り替えのお知らせ", body: "URLが変わりました", created_at: 1793577600 },
  { id: "2", title: "てすと", body: "てすと投稿", created_at: 1793577500 },
  { id: "3", title: "テスト", body: "テスト", created_at: 1793577400 },
  { id: "4", title: "test 2", body: "x", created_at: 1793577300 }
];

test("お知らせ：動作確認用の投稿は公開版に出さず、ログイン中の画面には残す", () => {
  assert.ok(isPlaceholderAnnouncement({ title: "てすと" }));
  assert.ok(isPlaceholderAnnouncement({ title: " Test! " }));
  assert.ok(!isPlaceholderAnnouncement({ title: "テスト機能を追加しました" }));
  assert.ok(!isPlaceholderAnnouncement({ title: "負荷テストのお知らせ" }));
  const pub = renderNewsPage(items, { publicView: true, origin: "https://eagleeye-ks.com" });
  assert.match(pub, /独自ドメインでの運用へ切り替えのお知らせ/);
  assert.doesNotMatch(pub, /てすと投稿|<h2>テスト<\/h2>|<h2>test 2<\/h2>/);
  const signedIn = renderNewsPage(items, { canPost: true, isOwner: true });
  assert.match(signedIn, /てすと投稿/);
  assert.match(renderNewsPage([items[1]], { publicView: true }), /お知らせはまだありません/);
});

test("サイトマップにプライバシーポリシーと利用規約。/contact はお問い合わせへ", () => {
  const sitemap = renderSitemapXml("https://eagleeye-ks.com", [1]);
  assert.match(sitemap, /<loc>https:\/\/eagleeye-ks\.com\/privacy<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/eagleeye-ks\.com\/terms<\/loc>/);
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /url\.pathname === "\/contact" \|\| url\.pathname === "\/contact-us"\) return Response\.redirect\(new URL\("\/support", url\)\.toString\(\), 301\)/);
  assert.ok(index.indexOf('url.pathname === "/contact"') < index.indexOf('if (url.pathname === "/support")'));
});

test("お知らせ：公開のお知らせが3件未満なら noindex（canonical・広告なし）。サイトマップに載せない", async () => {
  const { injectAdsense } = await import("../src/adsense.js");
  const one = renderNewsPage([items[0]], { publicView: true, origin: "https://eagleeye-ks.com" });
  assert.match(one, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(one, /rel="canonical"/);
  assert.equal(injectAdsense(one, "pub-1234567890123456"), one);
  const many = renderNewsPage([items[0], { ...items[0], id: "5", title: "新機能" }, { ...items[0], id: "6", title: "メンテナンス" }], { publicView: true, origin: "https://eagleeye-ks.com" });
  assert.match(many, /rel="canonical"/);
  assert.doesNotMatch(many, /noindex/);
  assert.doesNotMatch(renderSitemapXml("https://x", [1]), /<loc>https:\/\/x\/news<\/loc>/);
});

test("共通メニューの役割の問い合わせ：ログインしていない人には 204（コンソールにエラーを出さない）。ヘッダーなしは今まで通り 401", async () => {
  const worker = (await import("../src/index.js")).default;
  const ctx = { waitUntil() {}, passThroughOnException() {} };
  const optional = await worker.fetch(new Request("https://eagleeye-ks.com/api/me/advanced", { headers: { "x-ee-optional": "1" } }), {}, ctx);
  assert.equal(optional.status, 204);
  const plain = await worker.fetch(new Request("https://eagleeye-ks.com/api/me/advanced"), {}, ctx);
  assert.equal(plain.status, 401);
  const ui = readFileSync(new URL("../src/eagleeye-ui.js", import.meta.url), "utf8");
  assert.match(ui, /fetch\("\/api\/me\/advanced",\{credentials:"same-origin",cache:"no-store",headers:\{"x-ee-optional":"1"\}\}\)\s*\.then\(function\(response\)\{return response\.ok\?response\.json\(\):null;\}\)\s*\.catch\(function\(\)\{return null;\}\)/);
});
