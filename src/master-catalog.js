// マスターカタログ（/master-catalog）。2026-12-02・AdSense の審査対応で独自の読み物を増やす。
// ・10人の名前・担当の分野・5つのスキル（専門1＋スキル4）は kingshotmastery.com と kingshot.net で一致（kingshotguide.org も10人の名前が一致）。
// ・学院の条件（役場25・第3世代の英雄）、旅で出会って親密度1,000で町に住む、最初はヴィラ：3サイトで一致。
// ・来る時期は王国タイムライン（kingdom-timeline.js）から。
// ・名前の日本語表記はゲーム内の表記（2026-12-02 主人のゲーム画面：ヴィラ・パーン・ローマン・カスティリャ・グウィン・ウィルソン・エイナ・イスノ）。
//   どのマスターかは、親密度で上がる能力（攻撃力だけ・防御力だけ など）を kingshot.net と照らして対応づけた。
//   オーランド・キャサリンは主人のサーバーにまだ来ていないので altema の表記。英語名を並べて出す。
// ・能力とスキルのレベル別の数値は kingshot.net（master-data.js。主人の決定 2026-12-02 で正とする）。スキル名の日本語はまだ確かめていないので英語のまま。
import { CATALOG_CSS } from "./hero-catalog-page.js";
import { MASTER_DATA } from "./master-data.js";
import { KINGDOM_TIMELINE } from "./kingdom-timeline.js";

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const MASTER_CATALOG_DATE = "2026-12-02";

// [日本語名, 英語名, 担当, 関連ページ, [[スキル名（英語）, 効果], …（最初が専門）]]
export const MASTERS = Object.freeze([
  ["ヴィラ", "Valora", "熊狩り", "/guides/bear-hunt", [
    ["Hunter Instinct", "熊狩りで自分が与えるダメージのポイントが増える"],
    ["Dance of the Hunt", "熊狩りの集結の兵数の上限が増える"],
    ["Leader by Example", "熊狩りのたびに、装備の強化に使う素材が多くもらえる"],
    ["Weapon Obsession", "熊狩りのたびに、英雄装備の強化に使うハンマーが多くもらえる"],
    ["Savage Advantage", "熊狩りの部隊の兵数の上限が増える"]]],
  ["パーン", "Pan", "町の発展（採集・建設）", "", [
    ["Efficient Reserves", "採集した時間に応じて資源の箱がもらえる（1日の上限あり）"],
    ["Falconer", "見張り塔の偵察任務が1日に多くでき、欠片や黄金が手に入る"],
    ["Good Steward", "倉庫からの領主体力の回復が増える"],
    ["Master Architect", "すべての建設が速くなる"],
    ["Ways and Means", "ミステリーショップの通貨が増え、無料の更新が毎日もらえる"]]],
  ["ローマン", "Roman", "闘技場", "", [
    ["Star Belligerent", "闘技場の対戦のたびに、確率で闘技場の宝箱がもらえる"],
    ["Teacher of Champions", "闘技場で護衛の攻撃力と HP が上がる"],
    ["Winner Take All", "闘技場の毎日・毎週のトークンが増える"],
    ["Crowd Favorite", "闘技場のショップに割引の品が増える"],
    ["One Desire", "闘技場で英雄の攻撃力と HP が上がる"]]],
  ["カスティリャ", "Cassia", "戦闘全般", "/guides/rally-garrison", [
    ["Horn of Valor", "部隊の兵数の上限が増える"],
    ["Recruiter In Chief", "高レベルの兵士を無料で募集でき、兵士の勲章が多くもらえる"],
    ["Firepower to Win", "部隊の攻撃力と防御力が上がる"],
    ["Commando", "部隊の殺傷力と HP が上がる"],
    ["Inspiring Mobilization", "集結の兵数の上限が増える"]]],
  ["グウィン", "Guinevere", "聖剣争奪・聖剣頂上リーグ", "/guides/swordland-showdown", [
    ["Holy Sword Domain", "聖剣の近くで部隊の攻撃力と防御力が上がる"],
    ["Max Efficiency", "手に入るレリックコインが増える"],
    ["Merciful Heart", "イベント中の病院で、回数に限りのある無料の即時治療が使える"],
    ["Royal Guidance", "両イベントで部隊の殺傷力と HP が上がる"],
    ["Call of Round Table", "両イベントで集結の兵数の上限が増える"]]],
  ["ウィルソン", "Wilson", "同盟イベント", "", [
    ["Trade Decree", "同盟ショップが安くなり、個人の活動の宝箱の報酬が増える"],
    ["Mobilization Master", "同盟の動員イベントのポイントが増え、報酬の段階が増える"],
    ["Championship Publicity", "同盟選手権のバッジが増え、ショップの品が増える"],
    ["Viking Bounty", "ヴァイキングのイベントのポイントが増え、ポイントに応じて宝箱がもらえる"],
    ["Duel Sponsorship", "同盟の対抗戦のポイントが増え、毎日の報酬の段階が増える"]]],
  ["エイナ", "Aena", "商人の帝国（交易隊）", "", [
    ["Beneficent Mogul", "交易隊を襲うとき・襲われるときに部隊の攻撃力と防御力が上がる"],
    ["Shortcuts", "交易隊の移動時間が短くなり、無料の更新が増える"],
    ["Finder's Keepers", "襲撃に成功すると、確率で積み荷が多くもらえる"],
    ["Delivery Drive", "襲われたときに確率で積み荷を取り返す"],
    ["Trading Ace", "決まった回数ごとに最高レアの交易隊が出て、1日の交易隊が1つ増える"]]],
  ["イスノ", "Isnor", "エタニティズリーチ", "", [
    ["Old Hand", "エタニティズリーチの戦闘で部隊の殺傷力と HP が上がる"],
    ["Frontier Master", "守護兵を倒した部隊に、フロンティアスキルの経験値が多く入る"],
    ["Survival Skills", "出撃できる兵数が増え、負けた英雄の回復が速くなる"],
    ["Unexpected Benefits", "銅鉱石を手に入れると、チャームの設計図がもらえる"],
    ["Backchannels", "銅鉱石が自然に増え、たまるとチャームの素材がもらえる"]]],
  ["オーランド", "Olander", "KvK（王国対抗戦）", "/guides/kvk", [
    ["Battlefield Insight", "KvK の戦闘フェーズで攻撃力と防御力が上がる"],
    ["Oration", "準備フェーズのポイントが増え、個人ポイントの毎日の報酬の段階が増える"],
    ["Meritocracy", "王国コインが多くもらえ、KvK のショップの品が増える"],
    ["Combat Fervor", "戦闘フェーズで部隊の殺傷力と HP が上がる"],
    ["Combined Arms", "戦闘フェーズで集結の兵数の上限が増える"]]],
  ["キャサリン", "Catherine", "毎日の報酬・秘境の試練・ペットの冒険", "/guides/mystic-trial", [
    ["Conquest Boons", "討伐の放置時間に応じて宝箱がもらえる（1日の上限あり）"],
    ["Mystic Privileges", "秘境の試練のまとめて受け取る報酬で、クリスタルが増える"],
    ["Pet Master", "ペットの冒険の回数が増え、確率で報酬が2倍になる"],
    ["Beastly Bounty", "テラーの集結に勝つと宝箱がもらえる（1日の上限あり）"],
    ["Traveler Honors", "旅の活動で宝箱がもらえる（1日の上限あり）"]]]
].map(([name, en, area, guide, skills]) => Object.freeze({ name, en, area, guide, skills: Object.freeze(skills.map(([sen, effect], i) => Object.freeze({ en: sen, effect, expertise: i === 0 }))) })));

// 来る時期：タイムラインの「マスター」の行から。オーランド・キャサリンは日数ではなく、2026-11-09 から番号の小さい王国から順に。
export function masterArrival(name) {
  const m = KINGDOM_TIMELINE.find(item => item.category === "master" && item.detail.split("・").includes(name));
  if (m) return m.from === m.to ? `開設${m.from}日ごろ` : `開設${m.from}〜${m.to}日ごろ`;
  if (name === "オーランド" || name === "キャサリン") return "2026年11月9日から、王国1〜1331から順に";
  return "";
}

// 画像があるマスター（主人のゲーム画面のスクリーンショットから切り出したもの）
const MASTER_ICONS = Object.freeze(new Set(["valora", "pan", "roman", "cassia", "guinevere", "wilson", "aena", "isnor"]));
// 親密度の段階（kingshot.net の英語 → ゲーム画面の表記。主人のゲーム画面で、親密度 Lv30〜40＝顔見知り、50〜70＝同志、80＝一心同体）
const BOND = Object.freeze({ Acquaintance: "顔見知り", Casual: "同志", Close: "一心同体" });
const KIND = Object.freeze({ talent: "専門", military: "戦闘", economy: "生活" });
const STAT = Object.freeze({ "Attack": "部隊の攻撃力", "Defense": "部隊の防御力", "Lethality": "部隊の殺傷力", "Health": "部隊の HP" });
const EFFECT = Object.freeze({
  "Troop Lethality": "殺傷力", "Troop Health": "HP", "Rally Capacity": "集結の兵数", "Troop Attack": "攻撃力", "Troop Defense": "防御力",
  "Point Boost": "ポイント", "Item Gain": "もらえる数", "Daily Cap": "1日の上限", "Deployment Capacity": "部隊の兵数", "Shop Items": "ショップの品",
  "Extra Tier": "報酬の段階", "Chests": "宝箱", "Reward Boost": "報酬", "Chest Gain": "宝箱", "Reward Chance": "報酬の確率", "Price Drop": "値引き",
  "Recovery Time Down": "回復時間の短縮", "Effects": "効果", "Idle Time": "放置時間", "Refreshes": "無料の更新", "Escort Boost": "護衛の能力",
  "Arena Token Gain": "闘技場トークン", "Hero Stats Up": "英雄の能力", "Troops": "兵数", "Soldier's Medallion": "兵士の勲章", "Relic Coins Boost": "レリックコイン",
  "Free Heals": "無料の治療", "Free Attempts": "無料の回数", "Recovery Chance": "取り返す確率", "Completions": "回数", "Extra XP": "経験値",
  "Income Per Minute": "1分あたりの収入", "Kingdom Coins": "王国コイン", "Journeys": "旅の回数", "Extra Attempts": "追加の回数", "XP Part Count": "経験値の素材",
  "Forgehammers": "ハンマー", "Intel Missions": "偵察任務", "Governor Stamina": "領主体力", "Speed Boost (Hours)": "加速（時間）", "2x Reward Chance": "報酬2倍の確率"
});
const num = v => String(v).replace(/\.00(?=%|$)/, "").replace(/(\.\d)0(?=%|$)/, "$1");
const effectText = effs => effs.map(([k, v]) => `${EFFECT[k] || k} ${num(v)}`).join("・");
const reqText = r => {
  if (!r || r === "None") return "条件なし";
  if (r === "Stranger") return "最初から";
  return r.replace(/(Acquaintance|Casual|Close) (\d+)/g, (_, k, n) => `${BOND[k]}${n}`).replace(/ · Combined skill levels: (\d+)/, "・スキルの合計 Lv$1");
};

const MASTER_CSS = `.master-avatar-none{font-size:18px;opacity:.55}.mc-skill summary{cursor:pointer;color:var(--cyan);font-size:12px;font-weight:800;margin-top:8px}
.mc-skill table{width:100%;border-collapse:collapse;font-size:12px;margin-top:6px}.mc-skill th,.mc-skill td{padding:5px 4px;border-bottom:1px solid var(--border);text-align:left;vertical-align:top}
.mc-skill th{font-size:10px;color:var(--sub);white-space:nowrap}.mc-skill td:first-child{white-space:nowrap;font-weight:800}.mc-skill td.req{white-space:nowrap;color:var(--sub);font-size:11px}.mc-skill tr:last-child td{color:var(--gold)}
.master-list .hero-card-copy strong{word-break:keep-all}.master-list .skill-values small{white-space:nowrap}.master-list .skill-values span:last-child{flex:2.4}.master-list .skill-values b{white-space:normal;word-break:keep-all;overflow-wrap:anywhere}
.master-list .mc-skill details summary{display:block;min-height:0;padding:4px 0;margin-top:4px;list-style:none}.master-list .mc-skill details summary::-webkit-details-marker{display:none}.master-list .mc-skill details[open] summary{margin-bottom:2px}
.guide{margin-top:22px;padding:18px 16px;border:1px solid var(--border);border-radius:18px;background:var(--panel)}.guide h2{font-size:16px;margin:18px 0 8px}.guide h2:first-child{margin-top:0}
.guide p,.guide li{font-size:13.5px;line-height:1.85;color:#c3d2e2}.guide b{color:var(--text)}.guide ul{padding-left:20px;margin:6px 0}.guide table{width:100%;border-collapse:collapse;font-size:12.5px}.guide th,.guide td{padding:7px 6px;border-bottom:1px solid var(--border);text-align:left}.guide .mc-table{overflow-x:auto}.guide .mc-table th{white-space:nowrap}
@media(max-width:559px){.master-list{grid-template-columns:1fr}.master-list .skill-grid{grid-template-columns:1fr}}
@media(min-width:560px) and (max-width:699px){.master-list .hero-open{font-size:0}.master-list .hero-open b{font-size:15px;margin:0}}`;

const slugOf = en => en.toLowerCase();
function avatar(m, large = false) {
  const cls = "hero-avatar" + (large ? " hero-avatar-large" : "");
  const slug = slugOf(m.en);
  return MASTER_ICONS.has(slug)
    ? `<img class="${cls} hero-avatar-image" src="/assets/eagleeye/masters/${slug}.webp" alt="${esc(m.name)}" width="${large ? 62 : 46}" height="${large ? 62 : 46}" loading="lazy" decoding="async">`
    : `<span class="${cls} master-avatar-none" aria-hidden="true">🎓</span>`;
}

export function masterSkillCard(m, s, data) {
  const levels = data?.[2] || [];
  const last = levels.at(-1);
  const rows = levels.map(([effs, req], i) => `<tr><td>Lv${i + 1}</td><td>${esc(effectText(effs))}</td><td class="req">${esc(reqText(req))}</td></tr>`).join("");
  return `<article class="skill-card mc-skill"><div class="skill-card-top long"><div><span class="skill-kind">${esc(KIND[data?.[1]] || (s.expertise ? "専門" : "スキル"))}</span><h4>${esc(s.en)}</h4></div>`
    + (last ? `<div class="skill-values"><span><small>最大</small><b>Lv${levels.length}</b></span><i>·</i><span><small>最大の効果</small><b>${esc(effectText(last[0]))}</b></span></div>` : "")
    + `</div><p>${esc(s.effect)}</p>`
    + (rows ? `<details><summary>レベル別（${levels.length}段階）を見る</summary><table><thead><tr><th>スキル</th><th>効果</th><th>条件（親密度）</th></tr></thead><tbody>${rows}</tbody></table></details>` : "")
    + `</article>`;
}

function masterItem(m) {
  const data = MASTER_DATA[slugOf(m.en)] || { stats: [], skills: [] };
  const stats = data.stats.map(([k, v]) => `${STAT[k] || k} +${num(v)}`).join("・");
  const statCard = `<article class="skill-card"><div class="skill-card-top long"><div><span class="skill-kind">BOND</span><h4>親密度を最大（Lv100）にしたとき</h4></div></div><p><b>${esc(stats)}</b></p><p>親密度を上げると総力と部隊の能力が上がります。${m.guide ? `<a href="${esc(m.guide)}">関係するイベントの解説 →</a>` : ""}</p></article>`;
  const skills = m.skills.map((s, i) => masterSkillCard(m, s, data.skills[i])).join("");
  const detail = `<div class="hero-detail-head">${avatar(m, true)}<div><p class="eyebrow">マスター</p><h2>${esc(m.name)}</h2><p class="hero-source">${esc(m.en)} · ${esc(m.area)} · ${esc(masterArrival(m.name))}</p></div></div>`
    + `<section class="skill-group"><div class="group-heading"><h3>能力</h3><span>BOND</span></div><div class="skill-grid">${statCard}</div></section>`
    + `<section class="skill-group"><div class="group-heading"><h3>スキル（専門1＋スキル4）</h3><span>5 SKILLS</span></div><div class="skill-grid">${skills}</div></section>`;
  return `<div class="hero-item" id="${esc(slugOf(m.en))}" data-gen="all" data-hero="${esc((m.name + " " + m.en + " " + m.area).toLowerCase())}"><details class="hero-card"><summary>${avatar(m)}<span class="hero-card-copy"><span class="hero-card-title"><strong>${esc(m.name)}</strong></span><small>${esc(m.area)}</small></span><span class="hero-open">詳細 <b>＋</b></span></summary><div class="hero-detail">${detail}</div></details></div>`;
}

export function renderMasterCatalogPage({ origin = "" } = {}) {
  const canonical = origin + "/master-catalog";
  const rows = MASTERS.map(m => `<tr><th><a href="#${esc(slugOf(m.en))}">${esc(m.name)}</a></th><td>${esc(m.area)}</td><td>${esc(masterArrival(m.name))}</td></tr>`).join("");
  const title = "キングショット マスターカタログ（全10人の担当・時期・スキル） | EagleEye";
  const description = "キングショット（KingShot）のマスター10人（" + MASTERS.map(m => m.name).join("・") + "）が強くする分野、来る時期、5つのスキルとレベル別の効果をまとめました。";
  const jsonLd = origin ? { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", headline: "キングショット マスターカタログ", description: "キングショットの10人のマスターの担当分野・来る時期・スキル。", datePublished: MASTER_CATALOG_DATE, dateModified: MASTER_CATALOG_DATE, inLanguage: "ja", author: { "@type": "Organization", name: "EagleEye" }, publisher: { "@type": "Organization", name: "EagleEye" }, mainEntityOfPage: canonical },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "EagleEye", item: origin + "/" }, { "@type": "ListItem", position: 2, name: "マスターカタログ", item: canonical }] }
  ] } : null;
  const guide = `<section class="guide"><h2>マスターとは</h2>
<ul>
<li>マスターは、<b>マスター学院</b>で迎えるキャラクターです。学院は<b>役場25</b>で、王国に<b>第3世代の英雄</b>が来ていると使えます。</li>
<li>旅に出てマスターと出会い、<b>親密度が1,000</b>になるとそのマスターが町に住みます。<b>最初に来るのは必ずヴィラ</b>です。</li>
<li>どのマスターも、<b>ずっと効く「専門」1つと、スキル4つ</b>を持っていて、それぞれ決まった分野（熊狩り・闘技場・KvK など）を強くします。</li>
<li>親密度のレベルは1〜100で、上げると総力と部隊の能力も上がります。親密度とスキルを上げるには、それぞれ専用の素材を使います。</li>
<li>どのマスターも決まった分野にしか効かないので、<b>自分がよく参加するイベントに合ったマスターから育てる</b>のが基本です。</li>
</ul>

<h2>10人の一覧</h2>
<div class="mc-table"><table><thead><tr><th>マスター</th><th>強くする分野</th><th>来る時期</th></tr></thead><tbody>${rows}</tbody></table></div>
<p>来る時期は王国によって数日ずれます。自分の王国の開設日数は<a href="/kingdoms">王国ページ</a>で、英雄・ペットの解放とあわせた全体は<a href="/kingdom-timeline">王国タイムライン</a>で見られます。</p>

<h2>どのマスターから育てるか</h2>
<ul>
<li><b>集結を主催する人</b>：カスティリャ（部隊の兵数・攻撃力・殺傷力・集結の兵数）は戦闘全般に効きます。KvK の戦闘フェーズならオーランド、聖剣争奪ならグウィンが、そのイベントの中で同じ種類の効果を持っています。</li>
<li><b>熊狩りの報酬を増やしたい人</b>：ヴィラは熊狩りのダメージと、英雄装備の強化に使うハンマーを増やします（<a href="/guides/bear-hunt">熊狩りとは？</a>）。</li>
<li><b>町づくりを早めたい人</b>：パーンは建設を速くし、採集から資源の箱がもらえます。</li>
<li><b>毎日の報酬を積み上げたい人</b>：キャサリンは秘境の試練（<a href="/guides/mystic-trial">秘境の試練とは？</a>）とペットの冒険の報酬を増やします。</li>
</ul></section>`;
  const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0a1424"><title>${esc(title)}</title><meta name="description" content="${esc(description)}">`
    + (origin ? `<link rel="canonical" href="${esc(canonical)}"><meta property="og:type" content="website"><meta property="og:site_name" content="EagleEye"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonical)}">` : "")
    + (jsonLd ? '<script type="application/ld+json">' + JSON.stringify(jsonLd).replace(/</g, "\\u003c") + "</script>" : "")
    + `<style>${CATALOG_CSS}${MASTER_CSS}</style></head><body><main class="catalog"><a class="back" href="/">← ホーム</a>`
    + `<header class="hero"><p class="eyebrow">マスターカタログ</p><h1>キングショット マスター一覧</h1><p class="hero-copy">マスター学院で迎える10人のマスターが、どの分野を強くするか、来る時期、5つのスキルとレベル別の効果をまとめました。名前や分野で検索し、知りたいマスターだけを開けます。</p>`
    + `<div class="stats"><div class="stat"><b>${MASTERS.length}</b><span>収録マスター</span></div><div class="stat"><b>${MASTERS.length * 5}</b><span>収録スキル</span></div><div class="stat"><b>役場25</b><span>マスター学院</span></div></div></header>`
    + `<div class="search-wrap"><input class="search" id="hero-search" type="search" placeholder="マスター名・分野で検索…" aria-label="マスター名・分野で検索" autocomplete="off"></div>`
    + `<div class="tool-links"><a class="shard-link" href="/kingdom-timeline">📅 マスターが来る時期（王国タイムライン） →</a><a class="shard-link" href="/pet-catalog">🐾 ペットカタログ →</a></div>`
    + `<div class="section-top"><h2>マスター一覧</h2><span id="result-count">${MASTERS.length} 人</span></div><section class="hero-list master-list" id="hero-list">${MASTERS.map(masterItem).join("")}</section><div class="empty" id="empty">一致するマスターが見つかりません。</div>`
    + guide
    + `<p class="footer-note">EagleEye 調べ（${MASTER_CATALOG_DATE} 時点）。スキルの内容と数値はアップデートで変わることがあります。EagleEye はキングショットの非公式サービスです。マスターの画像はゲーム画面から切り出したもので、権利は Century Games に帰属します。</p></main>`
    + `<script>(function(){const input=document.getElementById("hero-search"),cards=[...document.querySelectorAll(".hero-item")],count=document.getElementById("result-count"),empty=document.getElementById("empty");input.addEventListener("input",function(){const q=this.value.trim().toLocaleLowerCase("ja");let n=0;cards.forEach(card=>{const match=!q||card.dataset.hero.includes(q)||card.textContent.toLocaleLowerCase("ja").includes(q);card.classList.toggle("hidden",!match);if(match)n++;});count.textContent=n+" 人";empty.style.display=n?"none":"block";});const dets=cards.map(c=>c.querySelector("details"));dets.forEach((d,i)=>d.addEventListener("toggle",()=>{cards[i].classList.toggle("is-open",d.open);if(d.open)dets.forEach((o,j)=>{if(j!==i&&o.open){o.open=false;cards[j].classList.remove("is-open");}});}));const h=location.hash.slice(1);if(h){const c=document.getElementById(h);if(c){const d=c.querySelector("details");if(d)d.open=true;}}})();</script></body></html>`;
  return html;
}
