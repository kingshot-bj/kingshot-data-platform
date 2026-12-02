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
