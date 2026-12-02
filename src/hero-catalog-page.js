import { HERO_SKILLS_JA } from "./hero-skills-ja.js";
import { breadcrumbJsonLd } from "./seo.js";
import { HERO_SLUGS as HERO_PAGE_SLUGS } from "./hero-slugs.js";
import { canonicalHeroName, heroRarity, heroNameVariants } from "./hero-shards.js";
import { heroGeneration } from "./hero-pages.js";

function esc(value) {
  return String(value ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

// 実際に登録されているスキルの種類だけを並べる（例：「討伐・遠征・専用装備」「討伐・遠征」）。
export function skillGroupLabel(data) {
  return (data?.groups || []).filter(g => (g.skills || []).length).map(g => String(g.type || "").replace(/スキル$/, "")).filter(Boolean).join("・");
}

// 出典は英雄ごとに1行にまとめ、小さく表示する（リンクの文字はサイト名だけ・nofollow）。
// スキル名・説明・数値はゲーム内の表記。アルテマはそれを転記したもので出典ではないので、名前もリンクも出さない。
const SOURCE_SITE_NAMES = {};
const GAME_TEXT_HOSTS = new Set(["altema.jp"]);
function isGameTextMirror(url) {
  try { return GAME_TEXT_HOSTS.has(new URL(url).host.replace(/^www\./, "")); } catch { return false; }
}
function sourceSiteName(url) {
  try { const host = new URL(url).host.replace(/^www\./, ""); return SOURCE_SITE_NAMES[host] || host; } catch { return ""; }
}
export function heroSourceUrls(data) {
  const urls = [data?.source, ...(data?.groups || []).flatMap(g => (g.skills || []).map(sk => sk.source))].filter(u => /^https?:\/\//.test(String(u || "")) && !isGameTextMirror(u));
  return [...new Set(urls)];
}
// 「ゲーム内の表記」＋（あれば）ほかの参考サイト
export function heroSourceLineHtml(data) {
  const links = heroSourceLinksHtml(data);
  return "ゲーム内の表記" + (links ? "・参考 " + links : "");
}
export function heroSourceLinksHtml(data) {
  return heroSourceUrls(data).map(u => '<a href="' + esc(u) + '" target="_blank" rel="nofollow noopener noreferrer">' + esc(sourceSiteName(u)) + '</a>').join("・");
}

function heroInitial(name) {
  return [...String(name || "")].slice(0, 2).join("");
}

export const HERO_TROOPS_JA = {
  "アルカ": "歩兵", "アマデウス": "歩兵", "エリック": "歩兵", "チャールズ": "歩兵",
  "レン&ロン": "弓兵", "ヘルガ": "歩兵", "ジェベル": "騎兵", "ゾーイ": "歩兵",
  "ヒルデ": "騎兵", "マリン": "弓兵", "イェーガー": "弓兵", "マーゴ": "騎兵",
  "ローザ": "弓兵", "龍飛": "歩兵", "スルード": "騎兵", "ビビアン": "弓兵",
  "トリトン": "歩兵", "ソフィア": "騎兵", "ヤン": "弓兵", "クイン": "弓兵",
  "ハワード": "歩兵", "ダイアナ": "弓兵", "チェンコ": "騎兵", "ゴードン": "騎兵",
  "オリーブ": "弓兵", "エドウィン": "騎兵", "フォルスト": "歩兵", "ファハド": "騎兵",
  "あまね": "弓兵", "インウー": "弓兵"
};

function troopBadge(name) {
  const troop = HERO_TROOPS_JA[name];
  if (!troop) return "";
  const icon = troop === "歩兵" ? "infantry.PNG" : troop === "騎兵" ? "cavalry.PNG" : "archer.PNG";
  return '<span class="catalog-troop" aria-label="兵種：' + esc(troop) + '"><img src="/assets/eagleeye/hero-troop/' + icon + '" alt="" loading="lazy"><span>' + esc(troop) + '</span></span>';
}

export function skillCard(skill) {
  return '<article class="skill-card">' +
    // Long values (e.g. "与ダメージ+25%、対象攻撃力-5%") go on their own row so the
    // skill name keeps its width instead of wrapping one character per line.
    '<div class="skill-card-top' + (String(skill.initial ?? "").length + String(skill.max ?? "").length > 12 ? ' long' : '') + '"><div><span class="skill-kind">SKILL</span><h4>' + esc(skill.name) + '</h4></div>' +
    '<div class="skill-values"><span><small>初期</small><b>' + esc(skill.initial) + '</b></span><i>→</i><span><small>最大</small><b>' + esc(skill.max) + '</b></span></div></div>' +
    '<p>' + esc(skill.description) + '</p>' +
    '</article>';
}

// 世代ごとのまとまり（データにある世代だけ。世代の記録がない英雄はレア度でまとめる）。
export function heroCatalogGroup(name) {
  const gen = heroGeneration(name);
  if (gen?.generation) {
    const when = gen.from === 0 ? "開設直後から" : `開設から${gen.from === gen.to ? gen.from : gen.from + "〜" + gen.to}日目ごろ`;
    return { key: "g" + gen.generation, order: gen.generation, title: `第${gen.generation}世代（レジェンド）`, note: when };
  }
  const r = heroRarity(name);
  if (r === "M") return { key: "m", order: 100, title: "そのほかのレジェンド英雄", note: "" };
  if (r === "E") return { key: "e", order: 200, title: "エピック英雄", note: "" };
  return { key: "r", order: 300, title: "レア英雄", note: "" };
}

// カタログの見た目（英雄・ペットで共通。2026-12-02 主人「英雄カタログと形式を統一しよう」）
export const CATALOG_CSS = ':root{color-scheme:dark;--bg:var(--ee-bg,#0a1424);--panel:var(--ee-panel,#0f2035);--raised:var(--ee-panel-raised,#172a40);--border:var(--ee-border-soft,#223b57);--text:var(--ee-text,#e8f3ff);--sub:var(--ee-subtext,#91a7bf);--cyan:var(--ee-cyan,#22d3ee);--gold:var(--ee-gold,#f0c75e)}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;line-height:1.55;padding-bottom:calc(28px + env(safe-area-inset-bottom))}a{color:var(--cyan);text-decoration:none}.catalog{width:min(100%,980px);margin:auto;padding:18px 14px 38px}.back{display:inline-flex;align-items:center;gap:8px;color:var(--sub);font-size:13px;padding:5px 0 16px}.hero{position:relative;overflow:hidden;padding:22px 19px;border:1px solid var(--border);border-radius:22px;background:radial-gradient(ellipse at 95% 0%,rgba(34,211,238,.17),transparent 43%),linear-gradient(145deg,var(--raised),var(--panel));box-shadow:0 14px 38px rgba(0,0,0,.15)}.eyebrow{margin:0 0 4px;color:var(--cyan);font-size:10px;font-weight:900;letter-spacing:.18em}.hero h1{font-size:clamp(26px,6vw,36px);margin:0;letter-spacing:.02em}.hero-copy{color:var(--sub);font-size:13px;margin:8px 0 17px;max-width:640px}.stats{display:flex;gap:9px;flex-wrap:wrap}.stat{padding:8px 12px;border:1px solid var(--border);background:rgba(4,13,25,.22);border-radius:12px;min-width:98px}.stat b{display:block;font-size:19px;line-height:1.2}.stat span{font-size:10px;color:var(--sub)}.search-wrap{position:sticky;top:0;z-index:5;padding:12px 0;background:linear-gradient(var(--bg) 80%,transparent)}.search{width:100%;min-height:48px;border:1px solid var(--border);border-radius:14px;padding:0 15px;background:var(--panel);color:var(--text);font:inherit;font-size:15px;outline:none}.search:focus{border-color:var(--cyan);box-shadow:0 0 0 3px rgba(34,211,238,.12)}.section-top{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:4px 2px 10px}.section-top h2{font-size:15px;margin:0}.section-top span{font-size:11px;color:var(--sub)}.hero-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.hero-card{min-width:0;border:1px solid var(--border);border-radius:16px;background:var(--panel);overflow:hidden;scroll-margin-top:90px}.hero-card[open]{grid-column:1/-1;border-color:rgba(34,211,238,.48);box-shadow:0 10px 30px rgba(0,0,0,.13)}.hero-card summary{display:flex;align-items:center;gap:10px;min-height:83px;padding:12px;cursor:pointer;list-style:none}.hero-card summary::-webkit-details-marker{display:none}.hero-avatar{flex:0 0 46px;width:46px;height:46px;display:grid;place-items:center;border-radius:14px;border:1px solid rgba(34,211,238,.35);background:linear-gradient(145deg,#24516b,#13273f 70%);color:#e8faff;font-weight:900;font-size:15px;box-shadow:inset 0 1px rgba(255,255,255,.08)}.hero-avatar-image{object-fit:cover;padding:0;background:var(--panel)}.hero-card-copy{min-width:0;flex:1}.hero-card-title{display:flex;align-items:center;flex-wrap:wrap;gap:5px;min-width:0}.hero-card-copy strong{display:block;font-size:14px;overflow-wrap:anywhere}.catalog-troop{display:inline-flex;align-items:center;gap:3px;padding:1px 5px;border:1px solid var(--border);border-radius:999px;background:rgba(34,211,238,.08);color:var(--text);font-size:10px;font-weight:800;line-height:1.2;white-space:nowrap}.catalog-troop img{display:block;width:20px;height:20px;object-fit:contain;flex:0 0 20px}.hero-card-copy small{display:block;color:var(--sub);font-size:10px;line-height:1.4;margin-top:3px}.hero-open{color:var(--cyan);font-size:10px;white-space:nowrap}.hero-open b{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:rgba(34,211,238,.1);font-size:15px;margin-left:3px}.hero-card[open] .hero-open b{transform:rotate(45deg)}.hero-detail{border-top:1px solid var(--border);padding:16px 12px 13px}.hero-detail-head{display:flex;align-items:center;gap:12px;margin-bottom:12px}.hero-avatar-large{width:62px;height:62px;flex-basis:62px;border-radius:18px;font-size:20px}.hero-detail-head h2{font-size:23px;margin:0;line-height:1.2}.hero-source{margin:6px 0 0;font-size:10px;color:var(--sub);opacity:.75}.hero-source a{color:inherit;text-decoration:underline;text-decoration-color:var(--border)}.hero-source span{color:var(--sub)}.data-note{font-size:11px;color:var(--sub);padding:10px 12px;margin:12px 0 16px;border-radius:10px;background:rgba(145,167,191,.07);border-left:3px solid var(--gold)}.skill-group{margin-top:17px}.group-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px}.group-heading h3{margin:0;font-size:14px}.group-heading span{font-size:9px;letter-spacing:.08em;color:var(--sub)}.skill-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.skill-card{min-width:0;padding:12px;border:1px solid var(--border);border-radius:13px;background:var(--raised)}.skill-card-top{display:flex;flex-direction:column;gap:9px}.skill-kind{font-size:8px;letter-spacing:.14em;color:var(--cyan);font-weight:900}.skill-card h4{font-size:14px;margin:3px 0 0;line-height:1.35}.skill-values{display:flex;align-items:center;gap:7px}.skill-values span{display:flex;flex-direction:column;min-width:0;flex:1;border:1px solid var(--border);border-radius:9px;padding:6px 8px;background:rgba(5,14,26,.25)}.skill-values small{font-size:9px;color:var(--sub)}.skill-values b{font-size:14px;overflow-wrap:anywhere;color:var(--text)}.skill-values i{font-style:normal;color:var(--cyan)}.skill-card p{font-size:12px;color:#c3d2e2;margin:10px 0;overflow-wrap:anywhere}.skill-source{font-size:10px;opacity:.7;text-align:right}.empty{display:none;padding:24px;text-align:center;color:var(--sub);border:1px dashed var(--border);border-radius:14px}.footer-note{font-size:10px;color:var(--sub);margin:18px 2px}.hidden{display:none!important}@media(min-width:700px){.catalog{padding:26px 22px 50px}.hero{padding:28px}.hero-list{grid-template-columns:repeat(3,minmax(0,1fr))}.hero-card[open]{grid-column:1/-1}.hero-card summary{padding:14px}.hero-detail{padding:22px}.skill-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:390px){.catalog{padding-left:10px;padding-right:10px}.hero-list{gap:7px}.hero-card summary{gap:7px;padding:9px;min-height:76px}.hero-avatar{width:39px;height:39px;flex-basis:39px;border-radius:12px;font-size:13px}.hero-card-copy strong{font-size:12px}.hero-card-copy small{font-size:9px}.hero-open{font-size:0}.hero-open b{font-size:14px;margin:0}.skill-grid{grid-template-columns:1fr}.skill-card{padding:12px}.skill-card-top{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end}.skill-values{min-width:130px;gap:4px}.skill-values b{font-size:12px}}@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}' +
    '.skill-card-top.long{display:flex!important;flex-direction:column;align-items:stretch}.skill-card-top.long .skill-values{min-width:0;width:100%}.skill-card-top.long .skill-values span{flex:1;min-width:0}.skill-card h4{word-break:keep-all;overflow-wrap:anywhere}.shard-link{display:block;margin:10px 0 0;padding:11px 14px;border:1px solid var(--border);border-radius:13px;background:var(--raised);color:var(--cyan);font-weight:800;font-size:13px;text-decoration:none}.hero-item{min-width:0;display:flex;flex-direction:column;border:1px solid var(--border);border-radius:16px;background:var(--panel);overflow:hidden;scroll-margin-top:90px}.hero-item.hidden{display:none}.gen-head{grid-column:1/-1;display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:12px 2px 0;padding-bottom:4px;border-bottom:1px solid var(--border)}.gen-head:first-child{margin-top:0}.gen-head h3{margin:0;font-size:14px}.gen-head span{font-size:11px;color:var(--sub)}.gen-head.hidden{display:none}.tool-links{display:grid;gap:8px;margin-top:10px}.tool-links .shard-link{margin:0}.hero-item.is-open{grid-column:1/-1;border-color:rgba(34,211,238,.48);box-shadow:0 10px 30px rgba(0,0,0,.13)}.hero-item .hero-card{border:0;border-radius:0;box-shadow:none;background:transparent;flex:1}.hero-go{display:flex;justify-content:space-between;align-items:center;gap:6px;min-height:40px;padding:8px 12px;border-top:1px solid var(--border);color:var(--cyan);text-decoration:none;font-size:12px;font-weight:800;line-height:1.35;overflow-wrap:anywhere}.hero-go b{flex:none}.hero-go:active{background:var(--raised)}';

export function renderHeroCatalogPage(iconByName = {}, { origin = "" } = {}) {
  const heroes = Object.entries(HERO_SKILLS_JA).map(([name, data]) => {
    const groups = data.groups || [];
    const count = groups.reduce((sum, group) => sum + (group.skills || []).length, 0);
    const iconPath = heroNameVariants(name).map(k => iconByName?.[k]).find(v => typeof v === "string" && /^[a-f0-9]{64}\.(?:png|jpg|webp|gif|avif)$/.test(v)) || "";
    const detailAvatar = iconPath
      ? '<img class="hero-avatar hero-avatar-large hero-avatar-image" src="/hero-icons/assets/' + esc(iconPath) + '" alt="' + esc(name) + '" loading="lazy">'
      : '<div class="hero-avatar hero-avatar-large">' + esc(heroInitial(name)) + '</div>';
    const detail = '<div class="hero-detail-head">' + detailAvatar + '<div><p class="eyebrow">英雄</p><h2>' + esc(name) + '</h2><p class="hero-source">出典：' + heroSourceLineHtml(data) + '</p></div></div>' +
      (HERO_PAGE_SLUGS[name] ? '<p class="hero-page-link"><a href="/heroes/' + HERO_PAGE_SLUGS[name] + '">' + esc(name) + 'の個別ページ（世代・欠片・同じ兵種の英雄） →</a></p>' : '') +
      '<p class="data-note">ゲーム内の表記をもとにしたスキル情報です。アップデートで数値や説明が変わることがあります。</p>' +
      groups.map(group => '<section class="skill-group"><div class="group-heading"><h3>' + esc(group.type) + '</h3><span>' + (group.skills || []).length + ' SKILLS</span></div><div class="skill-grid">' +
        (group.skills || []).map(skill => skillCard({ ...skill, heroSource: data.source })).join("") + '</div></section>').join("");
        const listAvatar = iconPath
      ? '<img class="hero-avatar hero-avatar-image" src="/hero-icons/assets/' + esc(iconPath) + '" alt="' + esc(name) + '" loading="lazy">'
      : '<span class="hero-avatar">' + esc(heroInitial(name)) + '</span>';
    const slug = HERO_PAGE_SLUGS[name] || "";
    const alias = heroNameVariants(name).filter(v => v !== name).join(" ");
    // 個別ページへのリンクはカードの外（開閉の summary とは別の要素）。slug がある英雄だけ。
    const pageLink = slug ? '<a class="hero-go" href="/heroes/' + esc(slug) + '" aria-label="' + esc(name) + 'の個別ページ（スキル・世代・欠片）">' + esc(name) + 'のページ <b>→</b></a>' : '';
    const group = heroCatalogGroup(name);
    return { name, count, group, html: '<div class="hero-item" data-gen="' + group.key + '" data-hero="' + esc((name + " " + alias).trim().toLowerCase()) + '"><details class="hero-card"><summary>' + listAvatar + '<span class="hero-card-copy"><span class="hero-card-title"><strong>' + esc(name) + '</strong>' + troopBadge(name) + '</span><small>' + count + ' スキル · ' + esc(skillGroupLabel(data)) + '</small></span><span class="hero-open">詳細 <b>＋</b></span></summary><div class="hero-detail">' + detail + '</div></details>' + pageLink + '</div>' };
  });
  const skillCount = heroes.reduce((sum, hero) => sum + hero.count, 0);
  const groups = [];
  for (const hero of heroes) { let g = groups.find(x => x.key === hero.group.key); if (!g) groups.push(g = { ...hero.group, heroes: [] }); g.heroes.push(hero); }
  groups.sort((a, b) => a.order - b.order);
  const listHtml = groups.map(g => '<div class="gen-head" data-gen-head="' + g.key + '"><h3>' + esc(g.title) + '</h3><span>' + (g.note ? esc(g.note) + ' · ' : '') + g.heroes.length + '人</span></div>' + g.heroes.map(h => h.html).join("")).join("");
  const html = '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0a1424"><title>キングショット 英雄一覧・スキルカタログ | EagleEye</title><meta name="description" content="キングショット（KingShot）の英雄のスキル一覧。討伐スキル・遠征スキルの効果と初期値・最大値を英雄ごとに日本語でまとめています。">' + (origin ? '<link rel="canonical" href="' + esc(origin) + '/hero-catalog">' + breadcrumbJsonLd(origin, [["EagleEye", "/"], ["英雄カタログ", "/hero-catalog"]]) : '') + '<style>' + CATALOG_CSS + '</style></head><body><main class="catalog"><a class="back" href="/">← ホーム</a><header class="hero"><p class="eyebrow">英雄カタログ</p><h1>キングショット 英雄一覧</h1><p class="hero-copy">英雄を世代ごとに並べ、討伐・遠征・専用装備のスキルをまとめています。英雄名で検索し、知りたいスキルだけを開けます。</p><div class="stats"><div class="stat"><b>' + heroes.length + '</b><span>収録英雄</span></div><div class="stat"><b>' + skillCount + '</b><span>収録スキル</span></div><div class="stat"><b>3</b><span>スキル分類</span></div></div></header><div class="search-wrap"><input class="search" id="hero-search" type="search" placeholder="英雄名で検索…" aria-label="英雄名で検索" autocomplete="off"></div><div class="tool-links"><a class="shard-link" href="/tools/hero-shards">⭐ 英雄の欠片の必要数を計算する →</a><a class="shard-link" href="/kingdom-timeline">📅 英雄が登場する時期（王国タイムライン） →</a></div><div class="section-top"><h2>世代別の英雄一覧</h2><span id="result-count">' + heroes.length + ' 英雄</span></div><section class="hero-list" id="hero-list">' + listHtml + '</section><div class="empty" id="empty">一致する英雄が見つかりません。</div><p class="footer-note">スキル情報は公開資料との照合記録です。ゲーム内で全件確認済みではありません。MightPulseのスキルIDとの対応が未確定のため、プレイヤー個人のスキルLvとは紐付けていません。</p></main><script>(function(){const input=document.getElementById("hero-search"),cards=[...document.querySelectorAll(".hero-item")],count=document.getElementById("result-count"),empty=document.getElementById("empty");input.addEventListener("input",function(){const q=this.value.trim().toLocaleLowerCase("ja");let n=0;cards.forEach(card=>{const match=!q||card.dataset.hero.includes(q)||card.textContent.toLocaleLowerCase("ja").includes(q);card.classList.toggle("hidden",!match);if(match)n++;});document.querySelectorAll(".gen-head").forEach(h=>{h.classList.toggle("hidden",!cards.some(c=>c.dataset.gen===h.dataset.genHead&&!c.classList.contains("hidden")));});count.textContent=n+" 英雄";empty.style.display=n?"none":"block";});const dets=cards.map(c=>c.querySelector("details"));dets.forEach((d,i)=>d.addEventListener("toggle",()=>{cards[i].classList.toggle("is-open",d.open);if(d.open)dets.forEach((o,j)=>{if(j!==i&&o.open){o.open=false;cards[j].classList.remove("is-open");}});}));})();</script></body></html>';
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
