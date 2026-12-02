// マスターカタログ（/master-catalog）。2026-12-02・AdSense の審査対応で独自の読み物を増やす。
// ・10人の名前・担当の分野・5つのスキル（専門1＋スキル4）は kingshotmastery.com と kingshot.net で一致（kingshotguide.org も10人の名前が一致）。
// ・学院の条件（役場25・第3世代の英雄）、旅で出会って親密度1,000で町に住む、最初はヴァローラ：3サイトで一致。
// ・来る時期は王国タイムライン（kingdom-timeline.js）から。
// ・名前の日本語表記は EagleEye の表記（英語版の名前をもとにしたカタカナ）。英語名を並べて出す。スキルの効果は数値を出さず内容だけ。
import { shell } from "./public-pages.js";
import { KINGDOM_TIMELINE } from "./kingdom-timeline.js";

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const MASTER_CATALOG_DATE = "2026-12-02";

// [日本語名, 英語名, 担当, 関連ページ, [[スキル名（英語）, 効果], …（最初が専門）]]
export const MASTERS = Object.freeze([
  ["ヴァローラ", "Valora", "熊狩り", "/guides/bear-hunt", [
    ["Hunter Instinct", "熊狩りで自分が与えるダメージのポイントが増える"],
    ["Dance of the Hunt", "熊狩りの集結の兵数の上限が増える"],
    ["Leader by Example", "熊狩りのたびに、装備の強化に使う素材が多くもらえる"],
    ["Weapon Obsession", "熊狩りのたびに、英雄装備の強化に使うハンマーが多くもらえる"],
    ["Savage Advantage", "熊狩りの部隊の兵数の上限が増える"]]],
  ["パン", "Pan", "町の発展（採集・建設）", "", [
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
  ["カシア", "Cassia", "戦闘全般", "/guides/rally-garrison", [
    ["Horn of Valor", "部隊の兵数の上限が増える"],
    ["Recruiter In Chief", "高レベルの兵士を無料で募集でき、兵士の勲章が多くもらえる"],
    ["Firepower to Win", "部隊の攻撃力と防御力が上がる"],
    ["Commando", "部隊の殺傷力と HP が上がる"],
    ["Inspiring Mobilization", "集結の兵数の上限が増える"]]],
  ["グィネヴィア", "Guinevere", "聖剣争奪・聖剣頂上リーグ", "/guides/swordland-showdown", [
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
  ["アエナ", "Aena", "商人の帝国（交易隊）", "", [
    ["Beneficent Mogul", "交易隊を襲うとき・襲われるときに部隊の攻撃力と防御力が上がる"],
    ["Shortcuts", "交易隊の移動時間が短くなり、無料の更新が増える"],
    ["Finder's Keepers", "襲撃に成功すると、確率で積み荷が多くもらえる"],
    ["Delivery Drive", "襲われたときに確率で積み荷を取り返す"],
    ["Trading Ace", "決まった回数ごとに最高レアの交易隊が出て、1日の交易隊が1つ増える"]]],
  ["イスノール", "Isnor", "エタニティズリーチ", "", [
    ["Old Hand", "エタニティズリーチの戦闘で部隊の殺傷力と HP が上がる"],
    ["Frontier Master", "守護兵を倒した部隊に、フロンティアスキルの経験値が多く入る"],
    ["Survival Skills", "出撃できる兵数が増え、負けた英雄の回復が速くなる"],
    ["Unexpected Benefits", "銅鉱石を手に入れると、チャームの設計図がもらえる"],
    ["Backchannels", "銅鉱石が自然に増え、たまるとチャームの素材がもらえる"]]],
  ["オランダー", "Olander", "KvK（王国対抗戦）", "/guides/kvk", [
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

// 来る時期：タイムラインの「マスター」の行から。オランダー・キャサリンは日数ではなく、2026-11-09 から番号の小さい王国から順に。
export function masterArrival(name) {
  const m = KINGDOM_TIMELINE.find(item => item.category === "master" && item.detail.split("・").includes(name));
  if (m) return m.from === m.to ? `開設${m.from}日ごろ` : `開設${m.from}〜${m.to}日ごろ`;
  if (name === "オランダー" || name === "キャサリン") return "2026年11月9日から、王国1〜1331から順に";
  return "";
}

const CSS = `<style>.mc-grid{display:grid;gap:12px}.mc-card{padding:14px 16px;border:1px solid var(--ee-border-soft);border-radius:14px;background:var(--ee-panel)}
.mc-card h2{margin:0;font-size:18px}.mc-card h2 small{font-size:12px;font-weight:600;color:var(--ee-subtext);margin-left:6px}.mc-tags{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 4px}.mc-tags span{padding:2px 8px;border-radius:999px;border:1px solid var(--ee-border);font-size:12px;color:var(--ee-subtext)}
.mc-card ul{margin:8px 0 0;padding-left:20px}.mc-card li{font-size:14px;line-height:1.75}.mc-card li small{color:var(--ee-subtext);font-size:11px;margin-left:4px}.mc-card .ex{font-weight:800}
.mc-table{overflow-x:auto;margin:8px 0}.mc-table table{width:100%;border-collapse:collapse;font-size:13px}.mc-table th,.mc-table td{padding:7px 6px;border-bottom:1px solid var(--ee-border-soft);text-align:left;white-space:nowrap}
article>p,article>ul>li{font-size:14px;line-height:1.85}article>ul{padding-left:20px}.mc-note{margin-top:22px;font-size:11px;color:var(--ee-subtext);line-height:1.7}</style>`;

function card(m) {
  const items = m.skills.map(s => `<li${s.expertise ? ' class="ex"' : ""}>${s.expertise ? "専門：" : ""}${esc(s.effect)}<small>${esc(s.en)}</small></li>`).join("");
  return `<section class="mc-card" id="${esc(m.en.toLowerCase())}"><h2>${esc(m.name)}<small>${esc(m.en)}</small></h2><div class="mc-tags"><span>${esc(m.area)}</span><span>${esc(masterArrival(m.name))}</span></div><ul>${items}</ul>${m.guide ? `<p style="margin:8px 0 0;font-size:13px"><a href="${esc(m.guide)}">関係するイベントの解説を読む →</a></p>` : ""}</section>`;
}

export function renderMasterCatalogPage({ origin = "" } = {}) {
  const canonical = origin + "/master-catalog";
  const rows = MASTERS.map(m => `<tr><th><a href="#${esc(m.en.toLowerCase())}">${esc(m.name)}</a></th><td>${esc(m.area)}</td><td>${esc(masterArrival(m.name))}</td></tr>`).join("");
  const body = `${CSS}<nav class="crumbs"><a href="/">EagleEye</a> › マスターカタログ</nav>
<article><h1>キングショット マスターカタログ</h1><p class="lead">マスター学院で迎える10人のマスターが、それぞれどの分野を強くするか、来る時期、5つのスキルの内容をまとめました。</p>

<h2>マスターとは</h2>
<ul>
<li>マスターは、<b>マスター学院</b>で迎えるキャラクターです。学院は<b>役場25</b>で、王国に<b>第3世代の英雄</b>が来ていると使えます。</li>
<li>旅に出てマスターと出会い、<b>親密度が1,000</b>になるとそのマスターが町に住みます。<b>最初に来るのは必ずヴァローラ</b>です。</li>
<li>どのマスターも、<b>ずっと効く「専門」1つと、スキル4つ</b>を持っていて、それぞれ決まった分野（熊狩り・闘技場・KvK など）を強くします。</li>
<li>親密度のレベルは1〜100で、上げると総力と部隊の能力も上がります。親密度とスキルを上げるには、それぞれ専用の素材を使います。</li>
<li>どのマスターも決まった分野にしか効かないので、<b>自分がよく参加するイベントに合ったマスターから育てる</b>のが基本です。</li>
</ul>

<h2>10人の一覧</h2>
<div class="mc-table"><table><thead><tr><th>マスター</th><th>強くする分野</th><th>来る時期</th></tr></thead><tbody>${rows}</tbody></table></div>
<p>来る時期は王国によって数日ずれます。自分の王国の開設日数は<a href="/kingdoms">王国ページ</a>で、英雄・ペットの解放とあわせた全体は<a href="/kingdom-timeline">王国タイムライン</a>で見られます。</p>

<h2>どのマスターから育てるか</h2>
<ul>
<li><b>集結を主催する人</b>：カシア（部隊の兵数・攻撃力・殺傷力・集結の兵数）は戦闘全般に効きます。KvK の戦闘フェーズならオランダー、聖剣争奪ならグィネヴィアが、そのイベントの中で同じ種類の効果を持っています。</li>
<li><b>熊狩りの報酬を増やしたい人</b>：ヴァローラは熊狩りのダメージと、英雄装備の強化に使うハンマーを増やします（<a href="/guides/bear-hunt">熊狩りとは？</a>）。</li>
<li><b>町づくりを早めたい人</b>：パンは建設を速くし、採集から資源の箱がもらえます。</li>
<li><b>毎日の報酬を積み上げたい人</b>：キャサリンは秘境の試練（<a href="/guides/mystic-trial">秘境の試練とは？</a>）とペットの冒険の報酬を増やします。</li>
</ul>

<div class="mc-grid">${MASTERS.map(card).join("")}</div>

<p class="mc-note">この表は、攻略サイト（kingshotmastery.com・kingshot.net・kingshotguide.org）のデータを EagleEye が読み比べ、一致している内容をまとめたものです（${MASTER_CATALOG_DATE} 時点）。マスターの名前は英語版の名前をもとにした EagleEye の表記で、スキル名は英語版の名前です。スキルの数値はアップデートで変わることがあります。いちばん新しい内容は、ゲーム内のマスター学院の画面で確かめてください。EagleEye はキングショットの非公式サービスです。</p></article>`;
  const jsonLd = origin ? { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", headline: "キングショット マスターカタログ", description: "キングショットの10人のマスターの担当分野・来る時期・スキル。", datePublished: MASTER_CATALOG_DATE, dateModified: MASTER_CATALOG_DATE, inLanguage: "ja", author: { "@type": "Organization", name: "EagleEye" }, publisher: { "@type": "Organization", name: "EagleEye" }, mainEntityOfPage: canonical },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "EagleEye", item: origin + "/" }, { "@type": "ListItem", position: 2, name: "マスターカタログ", item: canonical }] }
  ] } : null;
  return shell({ title: "キングショット マスターカタログ（全10人の担当・時期・スキル） | EagleEye", description: "キングショット（KingShot）のマスター10人（ヴァローラ・パン・ローマン・カシア・グィネヴィア・ウィルソン・アエナ・イスノール・オランダー・キャサリン）が強くする分野、来る時期、5つのスキルの内容をまとめました。", canonical, body, jsonLd, origin });
}
