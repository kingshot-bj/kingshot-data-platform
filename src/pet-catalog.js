// ペットカタログ（/pet-catalog）。2026-12-02・AdSense の審査対応で独自の読み物を増やす。
// ・中身は kingshotmastery.com・kingshot.net・kingshotguide.org で一致した事実だけ。言い切りで書く（docs/KINGSHOT_GAME_KNOWLEDGE.md の書き方のルール）。
//   - 最大レベル・スキルの効果（最大値）・持続：3サイトで一致
//   - クールタイム：kingshot.net と、kingshotmastery.com か kingshotguide.org のどちらかで一致。
//     リーガルホワイトライオン・アイアンクラッド戦象は kingshotguide.org だけ「Passive」だが、同じページで「2時間」の効果と書いているので kingshot.net の20時間を使う。
//   - 役場18・開設55日、ライオンにムース Lv15、マイティバイソンにジャイアントライノ Lv30：kingshotmastery.com・kingshot.net で一致
// ・解放の日数は王国タイムライン（kingdom-timeline.js）の幅をそのまま使う（3サイトの幅に合わせてある）。
// ・ゲーム内のスキル名（日本語）はまだ確かめていないので出さない（JARVIS に調査を依頼中・jarvis-core#134）。ペットの日本語名はタイムラインと同じ。
import { shell } from "./public-pages.js";
import { KINGDOM_TIMELINE } from "./kingdom-timeline.js";
import { GROWTH_PARTS_2026_12 } from "./reports.js";

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const PET_CATALOG_DATE = "2026-12-02";

// [世代, 日本語名, 英語名, 最大レベル, スキルの効果（最大）, 持続, クールタイム（時間）]
export const PETS = Object.freeze([
  [1, "グレイウルフ", "Gray Wolf", 50, "建設速度が15%上がる", "", 23],
  [1, "リンクス", "Lynx", 60, "領主体力を60回復する", "", 23],
  [1, "バイソン", "Bison", 60, "資源地の採集をすぐに終える", "", 15],
  [2, "チーター", "Cheetah", 70, "ペットのエサを500見つける", "", 23],
  [2, "ムース", "Moose", 70, "敵部隊の HP を5%下げる", "2時間", 20],
  [3, "ライオン", "Lion", 80, "荒野のアイテムを1つ見つける", "", 23],
  [3, "グリズリー", "Grizzly Bear", 80, "行軍速度が30%上がり、敵部隊の殺傷力を5%下げる", "2時間", 20],
  [4, "ジャイアントライノ", "Giant Rhino", 100, "全部隊の攻撃力が10%上がる", "2時間", 20],
  [4, "マイティバイソン", "Mighty Bison", 100, "部隊の兵数の上限が15,000増える", "2時間", 20],
  [5, "グレートムース", "Great Moose", 100, "集結の兵数の上限が150,000増える", "2時間", 20],
  [5, "アルファブラックパンサー", "Alpha Black Panther", 100, "部隊の殺傷力が10%上がる", "2時間", 20],
  [6, "リーガルホワイトライオン", "Regal White Lion", 100, "部隊の防御力が10%上がる", "2時間", 20],
  [6, "アイアンクラッド戦象", "Ironclad War Elephant", 100, "部隊の HP が10%上がる", "2時間", 20],
  [7, "アイアンクラッド戦熊", "Ironclad War Bear", 100, "敵部隊の防御力を10%下げる", "2時間", 20]
].map(([gen, name, en, maxLevel, effect, duration, cooldown]) => Object.freeze({ gen, name, en, maxLevel, maxSkill: maxLevel / 10, effect, duration, cooldown })));

export function petGeneration(gen) {
  const m = KINGDOM_TIMELINE.find(item => item.category === "pet" && item.title === `第${gen}世代ペット`);
  return m ? { from: m.from, to: m.to } : null;
}
const dayText = g => !g ? "" : g.from === g.to ? `${g.from}日` : `${g.from}〜${g.to}日`;

const CSS = `<style>.pc-gen{margin:22px 0 8px;font-size:18px}.pc-gen small{font-size:12px;font-weight:600;color:var(--ee-subtext);margin-left:6px}
.pc-grid{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}.pc-card{padding:12px 14px;border:1px solid var(--ee-border-soft);border-radius:14px;background:var(--ee-panel)}
.pc-card h3{margin:0;font-size:16px}.pc-card h3 small{font-size:11px;font-weight:600;color:var(--ee-subtext);margin-left:6px}.pc-card p{margin:6px 0 0;font-size:14px;line-height:1.7}
.pc-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.pc-meta span{padding:2px 8px;border-radius:999px;border:1px solid var(--ee-border);font-size:12px;color:var(--ee-subtext)}
.pc-table{overflow-x:auto;margin:8px 0}.pc-table table{width:100%;border-collapse:collapse;font-size:13px}.pc-table th,.pc-table td{padding:7px 6px;border-bottom:1px solid var(--ee-border-soft);text-align:left;white-space:nowrap}
article p,article li{font-size:14px;line-height:1.85}article ul{padding-left:20px}.pc-note{margin-top:22px;font-size:11px;color:var(--ee-subtext);line-height:1.7}</style>`;

function card(p) {
  const meta = [`最大 Lv${p.maxLevel}`, `スキル最大 Lv${p.maxSkill}`, p.duration ? `持続 ${p.duration}` : "", `クールタイム ${p.cooldown}時間`].filter(Boolean);
  return `<div class="pc-card"><h3>${esc(p.name)}<small>${esc(p.en)}</small></h3><p>スキル（最大）：<b>${esc(p.effect)}</b></p><div class="pc-meta">${meta.map(m => `<span>${esc(m)}</span>`).join("")}</div></div>`;
}

export function renderPetCatalogPage({ origin = "" } = {}) {
  const canonical = origin + "/pet-catalog";
  const gens = [...new Set(PETS.map(p => p.gen))];
  const sections = gens.map(gen => {
    const g = petGeneration(gen);
    return `<h2 class="pc-gen">第${gen}世代<small>王国の開設から${esc(dayText(g))}ごろ</small></h2><div class="pc-grid">${PETS.filter(p => p.gen === gen).map(card).join("")}</div>`;
  }).join("");
  const timelineRows = gens.map(gen => `<tr><th>第${gen}世代</th><td>${esc(dayText(petGeneration(gen)))}</td><td>${esc(PETS.filter(p => p.gen === gen).map(p => p.name).join("・"))}</td></tr>`).join("");
  const pet = GROWTH_PARTS_2026_12;
  const share = b => Math.round(b.pet / b.n * 1000) / 10 + "%";
  const body = `${CSS}<nav class="crumbs"><a href="/">EagleEye</a> › ペットカタログ</nav>
<article><h1>キングショット ペットカタログ</h1><p class="lead">全14匹のペットの、解放される時期・最大レベル・スキルの効果（最大値）をまとめました。自分の王国でいつ次のペットが来るかは、<a href="/kingdoms">王国ページ</a>の「王国タイムライン」で分かります。</p>

<h2>ペットの基本</h2>
<ul>
<li><b>捕まえられるのは、王国の開設から55日たってから</b>です。自分の役場が18になっている必要もあります。</li>
<li>ペットは<b>世代ごとに、王国の開設日数で解放</b>されます。自分の役場のレベルを上げても、早くは来ません。</li>
<li>レベルを上げると、<b>部隊の攻撃力・防御力と総力</b>が上がります。10レベルごとに、次の段階に進むための素材が必要です。段階が上がるたびに、スキルのレベルが1上がります（最大レベルの10分の1が、スキルの最大レベルです）。</li>
<li>スキルは使うと効果が出て、クールタイムのあいだは使えません。第2世代のムース以降の戦闘スキルは、効果が<b>2時間</b>続きます。</li>
<li><b>前のペットを育てておかないと捕まえられないペット</b>があります。ライオンはムースが Lv15、マイティバイソンはジャイアントライノが Lv30 になっている必要があります。</li>
</ul>

<h2>解放の時期</h2>
<div class="pc-table"><table><thead><tr><th>世代</th><th>王国の開設日数</th><th>ペット</th></tr></thead><tbody>${timelineRows}</tbody></table></div>
<p>日数は王国によって数日ずれます。英雄・マスター・黄金の解放もあわせて、<a href="/kingdom-timeline">王国タイムライン</a>にまとめています。</p>

${sections}

<h2>スキルの選び方の目安</h2>
<ul>
<li><b>戦闘の前に使うスキル</b>：ジャイアントライノ（攻撃力）・アルファブラックパンサー（殺傷力）・リーガルホワイトライオン（防御力）・アイアンクラッド戦象（HP）・アイアンクラッド戦熊（敵の防御力を下げる）は、効果が2時間続くので、KvK や集結の直前に使います。</li>
<li><b>集結の兵数</b>：グレートムースは集結の兵数の上限を増やすので、集結を主催する人に向いています。マイティバイソンは自分の部隊の兵数の上限を増やします。</li>
<li><b>毎日使うスキル</b>：グレイウルフ（建設速度）・リンクス（領主体力）・チーター（ペットのエサ）・ライオン（荒野のアイテム）は、クールタイムが終わるたびに使います。</li>
</ul>

<h2>EagleEye のデータで見るペット</h2>
<p>EagleEye の全王国の集計（2026-12-01〜02 時点）で、この30日でいちばん伸びた総力の項目が「ペット戦力」だった王国の割合は、開設90日以内で${share(pet[0])}、91〜180日で${share(pet[1])}、181〜365日で${share(pet[2])}、366〜500日で${share(pet[3])}、501日以降で${share(pet[4])}でした。新しい世代のペットが来る開設500日までは一定の割合がありますが、501日を過ぎると大きく減ります（<a href="/reports/power-growth-breakdown-2026-12">この30日で総力のどこが伸びた？</a>）。</p>
<p>王国ページの「この30日の動き」で、自分の王国でペット戦力がどれくらい伸びているかを見られます。</p>

<p class="pc-note">この表は、攻略サイト（kingshotmastery.com・kingshot.net・kingshotguide.org）のデータを EagleEye が読み比べ、一致している内容をまとめたものです（${PET_CATALOG_DATE} 時点）。スキルの数値はアップデートで変わることがあります。いちばん新しい内容は、ゲーム内のペットの画面で確かめてください。EagleEye はキングショットの非公式サービスです。</p></article>`;
  const jsonLd = origin ? { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", headline: "キングショット ペットカタログ", description: "キングショットの全14匹のペットの解放時期・最大レベル・スキルの効果。", datePublished: PET_CATALOG_DATE, dateModified: PET_CATALOG_DATE, inLanguage: "ja", author: { "@type": "Organization", name: "EagleEye" }, publisher: { "@type": "Organization", name: "EagleEye" }, mainEntityOfPage: canonical },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "EagleEye", item: origin + "/" }, { "@type": "ListItem", position: 2, name: "ペットカタログ", item: canonical }] }
  ] } : null;
  return shell({ title: "キングショット ペットカタログ（全14匹の解放時期・スキル） | EagleEye", description: "キングショット（KingShot）の全14匹のペットについて、王国の開設から何日で解放されるか、最大レベル、スキルの効果（最大値）・持続・クールタイムをまとめました。", canonical, body, jsonLd, origin });
}
