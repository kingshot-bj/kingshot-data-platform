// ペットカタログ（/pet-catalog）。2026-12-02・AdSense の審査対応で独自の読み物を増やす。
// ・中身は kingshotmastery.com・kingshot.net・kingshotguide.org で一致した事実だけ。言い切りで書く（docs/KINGSHOT_GAME_KNOWLEDGE.md の書き方のルール）。
//   - 最大レベル・スキルの効果（最大値）・持続：3サイトで一致
//   - クールタイム：kingshot.net と、kingshotmastery.com か kingshotguide.org のどちらかで一致。
//     巨大白獅子・巨大戦象は kingshotguide.org だけ「Passive」だが、同じページで「2時間」の効果と書いているので kingshot.net の20時間を使う。
//   - 役場18・開設55日、ライオンにヘラジカ Lv15、巨大蛮牛にジャイアントライノ Lv30：kingshotmastery.com・kingshot.net で一致
// ・解放の日数は王国タイムライン（kingdom-timeline.js）の幅をそのまま使う（3サイトの幅に合わせてある）。
// ・ペットの日本語名はゲーム内の表記（2026-12-02）。第1〜6世代は主人のゲーム画面と altema で一致。第7世代（巨大ウォーベアー）は
//   主人のサーバーにまだ出ていないので altema の表記（jarvis-core#134）。ゲーム内のスキル名（日本語）は、主人のゲーム画面で見たものだけ出す（SKILL_NAMES）。
// ・ペットの画像は、主人のゲーム画面のスクリーンショットから切り出したもの（public/assets/eagleeye/pets/）。無いペットは足跡の印を出す。
import { CATALOG_CSS } from "./hero-catalog-page.js";
import { PET_SKILL_LEVELS } from "./pet-skill-levels.js";
import { KINGDOM_TIMELINE } from "./kingdom-timeline.js";
import { GROWTH_PARTS_2026_12 } from "./reports.js";

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const PET_CATALOG_DATE = "2026-12-02";

// [世代, 日本語名, 英語名, 最大レベル, スキルの効果（最大）, 持続, クールタイム（時間）]
// 画像があるペット（ファイル名は英語名を小文字・ハイフンにしたもの）
export const PET_ICONS = Object.freeze(new Set(["gray-wolf", "lynx", "bison", "cheetah", "moose", "lion", "grizzly-bear", "giant-rhino", "mighty-bison", "great-moose", "alpha-black-panther", "regal-white-lion", "ironclad-war-elephant"]));
const slugOf = en => en.toLowerCase().replace(/[^a-z0-9]+/g, "-");
export const PETS = Object.freeze([
  [1, "グレイウルフ", "Gray Wolf", 50, "建設速度が15%上がる", "", 23],
  [1, "オオヤマネコ", "Lynx", 60, "領主体力を60回復する", "", 23],
  [1, "オックス", "Bison", 60, "資源地の採集をすぐに終える", "", 15],
  [2, "チーター", "Cheetah", 70, "ペットのエサを500見つける", "", 23],
  [2, "ヘラジカ", "Moose", 70, "敵部隊の HP を5%下げる", "2時間", 20],
  [3, "ライオン", "Lion", 80, "荒野のアイテムを1つ見つける", "", 23],
  [3, "グリズリー", "Grizzly Bear", 80, "行軍速度が30%上がり、敵部隊の殺傷力を5%下げる", "2時間", 20],
  [4, "ジャイアントライノ", "Giant Rhino", 100, "全部隊の攻撃力が10%上がる", "2時間", 20],
  [4, "巨大蛮牛", "Mighty Bison", 100, "部隊の兵数の上限が15,000増える", "2時間", 20],
  [5, "巨大ヘラジカ", "Great Moose", 100, "集結の兵数の上限が150,000増える", "2時間", 20],
  [5, "巨大黒豹", "Alpha Black Panther", 100, "部隊の殺傷力が10%上がる", "2時間", 20],
  [6, "巨大白獅子", "Regal White Lion", 100, "部隊の防御力が10%上がる", "2時間", 20],
  [6, "巨大戦象", "Ironclad War Elephant", 100, "部隊の HP が10%上がる", "2時間", 20],
  [7, "巨大ウォーベアー", "Ironclad War Bear", 100, "敵部隊の防御力を10%下げる", "2時間", 20]
].map(([gen, name, en, maxLevel, effect, duration, cooldown]) => Object.freeze({ gen, name, en, maxLevel, maxSkill: maxLevel / 10, effect, duration, cooldown, icon: PET_ICONS.has(slugOf(en)) ? `/assets/eagleeye/pets/${slugOf(en)}.webp` : "" })));

export function petGeneration(gen) {
  const m = KINGDOM_TIMELINE.find(item => item.category === "pet" && item.title === `第${gen}世代ペット`);
  return m ? { from: m.from, to: m.to } : null;
}
const dayText = g => !g ? "" : g.from === g.to ? `${g.from}日` : `${g.from}〜${g.to}日`;

// ゲーム内で見えるレア度（主人のゲーム画面 2026-12-02。グレイウルフには印が無い。第7世代はまだ見ていないので出さない）
// 一覧のカードに出す短い一言（長い説明は開いた詳細に出す。2026-12-02 実機で名前が細切れに折り返した）
const SHORT = Object.freeze({ "Gray Wolf": "建設速度 +15%", "Lynx": "領主体力 +60", "Bison": "採集をすぐ完了", "Cheetah": "エサを500見つける", "Moose": "敵の HP −5%", "Lion": "アイテムを1つ見つける", "Grizzly Bear": "行軍速度 +30%", "Giant Rhino": "攻撃力 +10%", "Mighty Bison": "兵数の上限 +15,000", "Great Moose": "集結の兵数 +150,000", "Alpha Black Panther": "殺傷力 +10%", "Regal White Lion": "防御力 +10%", "Ironclad War Elephant": "HP +10%", "Ironclad War Bear": "敵の防御力 −10%" });
// ゲーム内のスキル名（日本語）。主人のゲーム画面で見たものだけ（2026-12-02。altema はチーターを「心の癒し」と誤っていた）
const SKILL_NAMES = Object.freeze({ "Lynx": "心の癒し", "Cheetah": "鋭い嗅覚", "Grizzly Bear": "恐怖の咆哮", "Great Moose": "ヘラジカアタック" });
// スキルのレベル別の効果の書き方（v は PET_SKILL_LEVELS の効果の値）
const n = x => Number(x).toLocaleString("en-US");
const LEVEL_TEXT = Object.freeze({
  "gray-wolf": v => `建設速度 +${v[0]}%（5分）`, "lynx": v => `領主体力 +${v[0]}`, "bison": () => "採集をすぐ完了",
  "cheetah": v => `エサを${n(v[0])}見つける`, "moose": v => `敵の HP −${v[0]}%`, "lion": () => "アイテムを1つ見つける",
  "grizzly-bear": v => `行軍速度 +${v[0]}%・敵の殺傷力 −${v[1]}%`, "giant-rhino": v => `攻撃力 +${v[0]}%`, "mighty-bison": v => `兵数の上限 +${n(v[0])}`,
  "great-moose": v => `集結の兵数 +${n(v[0])}`, "alpha-black-panther": v => `殺傷力 +${v[0]}%`, "regal-white-lion": v => `防御力 +${v[0]}%`,
  "ironclad-war-elephant": v => `HP +${v[0]}%`, "ironclad-war-bear": v => `敵の防御力 −${v[0]}%`
});
const RARITY = Object.freeze({ "Lynx": "N", "Bison": "N", "Cheetah": "R", "Moose": "R", "Lion": "SR", "Grizzly Bear": "SR", "Giant Rhino": "SSR", "Mighty Bison": "SSR", "Great Moose": "SSR", "Alpha Black Panther": "SSR", "Regal White Lion": "SSR", "Ironclad War Elephant": "SSR" });

// 英雄カタログと同じ形（2026-12-02 主人「英雄カタログと形式を統一しようぜ」）：見出し・検索・世代ごとの区切り・開くと詳細が出るカード。
const PET_CSS = `.pet-rarity{display:inline-flex;align-items:center;padding:1px 6px;border:1px solid var(--border);border-radius:999px;background:rgba(240,199,94,.1);color:var(--gold);font-size:10px;font-weight:900;line-height:1.3}
.pet-rarity.r-N{color:#86efac;background:rgba(134,239,172,.08)}.pet-rarity.r-R{color:#7dd3fc;background:rgba(125,211,252,.08)}.pet-rarity.r-SR{color:#d8b4fe;background:rgba(216,180,254,.1)}
.pet-avatar-none{font-size:20px;opacity:.55}.guide{margin-top:22px;padding:18px 16px;border:1px solid var(--border);border-radius:18px;background:var(--panel)}.guide h2{font-size:16px;margin:18px 0 8px}.guide h2:first-child{margin-top:0}
.guide p,.guide li{font-size:13.5px;line-height:1.85;color:#c3d2e2}.guide b{color:var(--text)}.guide ul{padding-left:20px;margin:6px 0}.guide table{width:100%;border-collapse:collapse;font-size:12.5px}.guide th,.guide td{padding:7px 6px;border-bottom:1px solid var(--border);text-align:left}.guide th{white-space:nowrap}.guide .tbl{overflow-x:auto}
.pet-list .hero-card-copy strong{word-break:keep-all;overflow-wrap:anywhere}
.pet-list .skill-values b,.pet-list .skill-values small{white-space:nowrap}
.pet-levels{margin-top:12px;padding:12px;border:1px solid var(--border);border-radius:13px;background:var(--raised)}.pet-levels h4{margin:3px 0 8px;font-size:14px}
.pet-levels table{width:100%;border-collapse:collapse;font-size:12.5px}.pet-levels th,.pet-levels td{padding:6px 4px;border-bottom:1px solid var(--border);text-align:left;vertical-align:top}
.pet-levels th{font-size:10px;color:var(--sub);font-weight:700;white-space:nowrap}.pet-levels td:first-child{white-space:nowrap;font-weight:800}.pet-levels td.req{white-space:nowrap;color:var(--sub);font-size:11px}.pet-levels tr:last-child td{border-bottom:0;color:var(--gold)}
.pet-levels .note{margin:8px 0 0;font-size:11px;color:var(--sub)}
@media(max-width:559px){.pet-list{grid-template-columns:1fr}.pet-list .hero-card summary{min-height:68px}.pet-list .skill-grid{grid-template-columns:1fr}}
@media(min-width:560px) and (max-width:699px){.pet-list .hero-open{font-size:0}.pet-list .hero-open b{font-size:15px;margin:0}}`;

function avatar(p, large = false) {
  const cls = "hero-avatar" + (large ? " hero-avatar-large" : "");
  return p.icon
    ? `<img class="${cls} hero-avatar-image" src="${esc(p.icon)}" alt="${esc(p.name)}" width="${large ? 62 : 46}" height="${large ? 62 : 46}" loading="lazy" decoding="async">`
    : `<span class="${cls} pet-avatar-none" aria-hidden="true">🐾</span>`;
}

// スキルのレベル別の表（効果・解放の条件。クールタイムがレベルで変わるペットだけ、その列も出す）
export function levelTable(p) {
  const slug = p.en.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const rows = PET_SKILL_LEVELS[slug];
  const text = LEVEL_TEXT[slug];
  if (!rows || !text) return "";
  const cds = [...new Set(rows.map(r => r[1]))];
  const varies = cds.length > 1;
  const body = rows.map(([v, cd, req], i) => `<tr><td>Lv${i + 1}</td><td>${esc(text(v))}</td>${varies ? `<td>${cd}時間</td>` : ""}<td class="req">ペット Lv${req}</td></tr>`).join("");
  return `<div class="pet-levels"><span class="skill-kind">LEVELS</span><h4>スキルのレベル別</h4><table><thead><tr><th>スキル</th><th>効果</th>${varies ? "<th>クールタイム</th>" : ""}<th>解放</th></tr></thead><tbody>${body}</tbody></table>`
    + `<p class="note">「解放」は、そのスキルのレベルが使えるようになるペットのレベル（その段階の突破）です。${varies ? "スキルのレベルが上がるとクールタイムが短くなります。" : `クールタイムはどのレベルも${cds[0]}時間です。`}</p></div>`;
}

function petItem(p) {
  const rarity = RARITY[p.en] ? `<span class="pet-rarity r-${RARITY[p.en]}">${RARITY[p.en]}</span>` : "";
  const skillName = SKILL_NAMES[p.en] ? `${SKILL_NAMES[p.en]}（最大 Lv${p.maxSkill}）` : `スキル（最大 Lv${p.maxSkill}）`;
  const skill = `<article class="skill-card"><div class="skill-card-top long"><div><span class="skill-kind">SKILL</span><h4>${esc(skillName)}</h4></div>`
    + `<div class="skill-values"><span><small>持続</small><b>${esc(p.duration || "すぐ")}</b></span><i>·</i><span><small>クールタイム</small><b>${p.cooldown}時間</b></span></div></div>`
    + `<p>${esc(p.effect)}</p></article>`;
  const stats = `<article class="skill-card"><div class="skill-card-top long"><div><span class="skill-kind">GROWTH</span><h4>育成</h4></div>`
    + `<div class="skill-values"><span><small>最大レベル</small><b>Lv${p.maxLevel}</b></span><i>·</i><span><small>世代</small><b>第${p.gen}世代</b></span></div></div>`
    + `<p>レベルを上げると部隊の攻撃力・防御力が上がります。10レベルごとの段階でスキルのレベルが1上がります。</p></article>`;
  const detail = `<div class="hero-detail-head">${avatar(p, true)}<div><p class="eyebrow">ペット</p><h2>${esc(p.name)}</h2><p class="hero-source">${esc(p.en)}</p></div></div>`
    + `<section class="skill-group"><div class="group-heading"><h3>スキルと育成</h3><span>PET</span></div><div class="skill-grid">${skill}${stats}</div>${levelTable(p)}</section>`;
  return `<div class="hero-item" data-gen="g${p.gen}" data-hero="${esc((p.name + " " + p.en).toLowerCase())}"><details class="hero-card"><summary>${avatar(p)}<span class="hero-card-copy"><span class="hero-card-title"><strong>${esc(p.name)}</strong>${rarity}</span><small>${esc(SHORT[p.en] || p.effect)}</small></span><span class="hero-open">詳細 <b>＋</b></span></summary><div class="hero-detail">${detail}</div></details></div>`;
}

export function renderPetCatalogPage({ origin = "" } = {}) {
  const canonical = origin + "/pet-catalog";
  const gens = [...new Set(PETS.map(p => p.gen))];
  const listHtml = gens.map(gen => {
    const pets = PETS.filter(p => p.gen === gen);
    return `<div class="gen-head" data-gen-head="g${gen}"><h3>第${gen}世代</h3><span>開設から${esc(dayText(petGeneration(gen)))}ごろ · ${pets.length}匹</span></div>${pets.map(petItem).join("")}`;
  }).join("");
  const timelineRows = gens.map(gen => `<tr><th>第${gen}世代</th><td>${esc(dayText(petGeneration(gen)))}</td><td>${esc(PETS.filter(p => p.gen === gen).map(p => p.name).join("・"))}</td></tr>`).join("");
  const pet = GROWTH_PARTS_2026_12;
  const share = b => Math.round(b.pet / b.n * 1000) / 10 + "%";
  const title = "キングショット ペットカタログ（全14匹の解放時期・スキル） | EagleEye";
  const description = "キングショット（KingShot）の全14匹のペットについて、王国の開設から何日で解放されるか、最大レベル、スキルの効果（最大値）・持続・クールタイムをまとめました。";
  const jsonLd = origin ? { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", headline: "キングショット ペットカタログ", description: "キングショットの全14匹のペットの解放時期・最大レベル・スキルの効果。", datePublished: PET_CATALOG_DATE, dateModified: PET_CATALOG_DATE, inLanguage: "ja", author: { "@type": "Organization", name: "EagleEye" }, publisher: { "@type": "Organization", name: "EagleEye" }, mainEntityOfPage: canonical },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "EagleEye", item: origin + "/" }, { "@type": "ListItem", position: 2, name: "ペットカタログ", item: canonical }] }
  ] } : null;
  const guide = `<section class="guide"><h2>ペットの基本</h2>
<ul>
<li><b>捕まえられるのは、王国の開設から55日たってから</b>です。自分の役場が18になっている必要もあります。</li>
<li>ペットは<b>世代ごとに、王国の開設日数で解放</b>されます。自分の役場のレベルを上げても、早くは来ません。</li>
<li>レベルを上げると、<b>部隊の攻撃力・防御力と総力</b>が上がります。10レベルごとに、次の段階に進むための素材が必要です。段階が上がるたびに、スキルのレベルが1上がります（最大レベルの10分の1が、スキルの最大レベルです）。</li>
<li>スキルは使うと効果が出て、クールタイムのあいだは使えません。第2世代のヘラジカ以降の戦闘スキルは、効果が<b>2時間</b>続きます。</li>
<li><b>前のペットを育てておかないと捕まえられないペット</b>があります。ライオンはヘラジカが Lv15、巨大蛮牛はジャイアントライノが Lv30 になっている必要があります。</li>
</ul>
<h2>解放の時期</h2>
<div class="tbl"><table><thead><tr><th>世代</th><th>王国の開設日数</th><th>ペット</th></tr></thead><tbody>${timelineRows}</tbody></table></div>
<p>日数は王国によって数日ずれます。英雄・マスター・黄金の解放もあわせて、<a href="/kingdom-timeline">王国タイムライン</a>にまとめています。</p>
<h2>スキルの選び方の目安</h2>
<ul>
<li><b>戦闘の前に使うスキル</b>：ジャイアントライノ（攻撃力）・巨大黒豹（殺傷力）・巨大白獅子（防御力）・巨大戦象（HP）・巨大ウォーベアー（敵の防御力を下げる）は、効果が2時間続くので、KvK や集結の直前に使います。</li>
<li><b>集結の兵数</b>：巨大ヘラジカは集結の兵数の上限を増やすので、集結を主催する人に向いています。巨大蛮牛は自分の部隊の兵数の上限を増やします。</li>
<li><b>毎日使うスキル</b>：グレイウルフ（建設速度）・オオヤマネコ（領主体力）・チーター（ペットのエサ）・ライオン（荒野のアイテム）は、クールタイムが終わるたびに使います。</li>
</ul>
<h2>EagleEye のデータで見るペット</h2>
<p>EagleEye の全王国の集計（2026-12-01〜02 時点）で、この30日でいちばん伸びた総力の項目が「ペット戦力」だった王国の割合は、開設90日以内で${share(pet[0])}、91〜180日で${share(pet[1])}、181〜365日で${share(pet[2])}、366〜500日で${share(pet[3])}、501日以降で${share(pet[4])}でした。新しい世代のペットが来る開設500日までは一定の割合がありますが、501日を過ぎると大きく減ります（<a href="/reports/power-growth-breakdown-2026-12">この30日で総力のどこが伸びた？</a>）。</p>
<p>王国ページの「この30日の動き」で、自分の王国でペット戦力がどれくらい伸びているかを見られます。</p></section>`;
  const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0a1424"><title>${esc(title)}</title><meta name="description" content="${esc(description)}">`
    + (origin ? `<link rel="canonical" href="${esc(canonical)}"><meta property="og:type" content="website"><meta property="og:site_name" content="EagleEye"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonical)}">` : "")
    + (jsonLd ? '<script type="application/ld+json">' + JSON.stringify(jsonLd).replace(/</g, "\\u003c") + "</script>" : "")
    + `<style>${CATALOG_CSS}${PET_CSS}</style></head><body><main class="catalog"><a class="back" href="/">← ホーム</a>`
    + `<header class="hero"><p class="eyebrow">ペットカタログ</p><h1>キングショット ペット一覧</h1><p class="hero-copy">全14匹のペットを世代ごとに並べ、解放される時期・最大レベル・スキルの効果（最大値）をまとめました。ペット名で検索し、知りたいペットだけを開けます。</p>`
    + `<div class="stats"><div class="stat"><b>${PETS.length}</b><span>収録ペット</span></div><div class="stat"><b>${gens.length}</b><span>世代</span></div><div class="stat"><b>55日</b><span>ペットの解放</span></div></div></header>`
    + `<div class="search-wrap"><input class="search" id="hero-search" type="search" placeholder="ペット名で検索…" aria-label="ペット名で検索" autocomplete="off"></div>`
    + `<div class="tool-links"><a class="shard-link" href="/kingdom-timeline">📅 ペットが来る時期（王国タイムライン） →</a><a class="shard-link" href="/master-catalog">🎓 マスターカタログ →</a></div>`
    + `<div class="section-top"><h2>世代別のペット一覧</h2><span id="result-count">${PETS.length} 匹</span></div><section class="hero-list pet-list" id="hero-list">${listHtml}</section><div class="empty" id="empty">一致するペットが見つかりません。</div>`
    + guide
    + `<p class="footer-note">EagleEye 調べ（${PET_CATALOG_DATE} 時点）。スキルの数値はアップデートで変わることがあります。EagleEye はキングショットの非公式サービスです。ペットの画像はゲーム画面から切り出したもので、権利は Century Games に帰属します。</p></main>`
    + `<script>(function(){const input=document.getElementById("hero-search"),cards=[...document.querySelectorAll(".hero-item")],count=document.getElementById("result-count"),empty=document.getElementById("empty");input.addEventListener("input",function(){const q=this.value.trim().toLocaleLowerCase("ja");let n=0;cards.forEach(card=>{const match=!q||card.dataset.hero.includes(q)||card.textContent.toLocaleLowerCase("ja").includes(q);card.classList.toggle("hidden",!match);if(match)n++;});document.querySelectorAll(".gen-head").forEach(h=>{h.classList.toggle("hidden",!cards.some(c=>c.dataset.gen===h.dataset.genHead&&!c.classList.contains("hidden")));});count.textContent=n+" 匹";empty.style.display=n?"none":"block";});const dets=cards.map(c=>c.querySelector("details"));dets.forEach((d,i)=>d.addEventListener("toggle",()=>{cards[i].classList.toggle("is-open",d.open);if(d.open)dets.forEach((o,j)=>{if(j!==i&&o.open){o.open=false;cards[j].classList.remove("is-open");}});}));})();</script></body></html>`;
  return html;
}
