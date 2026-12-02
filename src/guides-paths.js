// 読み物（/guides）の URL。サイトマップ（public-pages.js）から読み込むので、guides.js とは分けておく（読み込み合いを避ける）。
export const GUIDE_SLUGS = Object.freeze(["swordland-showdown", "swordland-summit-league", "kvk", "mystic-trial", "bear-hunt", "rally-garrison", "read-your-kingdom"]);
export const GUIDE_PATHS = Object.freeze(["/guides", ...GUIDE_SLUGS.map(s => "/guides/" + s)]);
// 英語版がある記事（guides-en.js）。2026-12-02 に足した3本はまだ日本語版だけ。
export const GUIDE_SLUGS_EN = Object.freeze(["swordland-showdown", "swordland-summit-league", "kvk"]);
export const GUIDE_PATHS_EN = Object.freeze(["/en/guides", ...GUIDE_SLUGS_EN.map(s => "/en/guides/" + s)]);
