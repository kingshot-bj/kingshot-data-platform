// データレポート（/reports）。EagleEye が集めた数字から分かったことをまとめた読み物（2026-11-16）。
// ・攻略記事ではない。ゲームのやり方は書かず、数字とその読み方だけを書く。勝敗の予想はしない。
// ・総力は強さと比例しない（docs/KINGSHOT_GAME_KNOWLEDGE.md）。ただし数字が示す関係は正直に書く（言い過ぎない）。
// ・数字は 2026-11-16 に D1 の集計（kingdom_stats_current・kvk_mystic_summary・kingdom_mystic_current・kvk_matchups）から出したもの。
//   ページを開くたびには計算しない（静的）。更新するときは数字と日付をまとめて直す。
import { shell } from "./public-pages.js";
import { stageLabelFromValue } from "./kvk-mystic.js";

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const st = v => stageLabelFromValue(Math.round(v)) || "—";
const pct = (a, b) => Math.round(a / b * 1000) / 10 + "%";
const nf = n => Number(n).toLocaleString("ja-JP");

export const REPORT_DATE = "2026-11-16";
const SOURCE_NOTE = `<p class="rnote">データ：EagleEye が集めたゲーム内の公開データ（王国の集計は ${REPORT_DATE} 時点、秘境の試練は 11/3〜11/16 ごろの記録）。EagleEye はキングショットの非公式サービスです。</p>`;

// ---- 集計した数字（2026-11-16）----
export const MYSTIC_STATS = Object.freeze([
  { key: "coliseum", label: "闘技場", n: 2582, max: 1008, p99: 950, p90: 859, p50: 658, le180: 380, d181: 582, gt365: 762, rho: 0.717 },
  { key: "forest_of_life", label: "生命の森", n: 2506, max: 478, p99: 460, p90: 405, p50: 259, le180: 117.2, d181: 212.2, gt365: 341.2, rho: 0.661 },
  { key: "crystal_cave", label: "水晶鉱山", n: 2582, max: 512, p99: 507, p90: 437, p50: 348, le180: 230.9, d181: 335.8, gt365: 382.4, rho: 0.735 },
  { key: "knowledge_nexus", label: "知識の枢軸", n: 2582, max: 518, p99: 481, p90: 370, p50: 282, le180: 150.3, d181: 240.2, gt365: 325.2, rho: 0.696 },
  { key: "molten_fort", label: "溶岩要塞", n: 2582, max: 527, p99: 525, p90: 484, p50: 409, le180: 325.7, d181: 403.5, gt365: 439, rho: 0.716 },
  { key: "radiant_spire", label: "輝光の塔", n: 2582, max: 1190, p99: 1109, p90: 949, p50: 691, le180: 338.1, d181: 588.9, gt365: 836.3, rho: 0.709 }
]);
// 開設500〜600日の王国（520王国）だけで比べた輝光の塔
export const COHORT = Object.freeze({ from: 500, to: 600, n: 520, rho: 0.693, mysticTop10: 52, mysticTop10PowerBelowMedian: 7, powerTop10: 52, powerTop10MysticBelowMedian: 3 });
export const COHORT_EXAMPLES = Object.freeze([
  { kid: 66, age: 595, power: 65.2e9, powerRank: 414, v: 1063, mysticRank: 47 },
  { kid: 67, age: 594, power: 48.6e9, powerRank: 483, v: 1060, mysticRank: 50 },
  { kid: 120, age: 579, power: 52.5e9, powerRank: 462, v: 1005, mysticRank: 102 },
  { kid: 217, age: 557, power: 237.5e9, powerRank: 24, v: 882, mysticRank: 277 },
  { kid: 181, age: 565, power: 227.6e9, powerRank: 33, v: 878, mysticRank: 288 },
  { kid: 444, age: 520, power: 171.4e9, powerRank: 114, v: 822, mysticRank: 362 }
]);
export const KVK_S23 = Object.freeze({ season: 23, pairs: 1219, even: 146, close: 194, sweep: 319, decided: 1073, powerLeaderAlsoMystic: 481, powerLeaderBehind: 592, powerLeaderBehind20: 360, avgPowerRatio: 1.38 });
export const GROWTH_BUCKETS = Object.freeze([
  { label: "0〜30日", n: 62, power: 14.6, gain: 3.39, gainPct: 46.3, max: 6.5 },
  { label: "31〜60日", n: 62, power: 31.1, gain: 2.55, gainPct: 9.1, max: 4.2 },
  { label: "61〜90日", n: 70, power: 53.5, gain: 2.99, gainPct: 6.0, max: 4.2 },
  { label: "91〜120日", n: 89, power: 55.8, gain: 3.35, gainPct: 6.4, max: 6.1 },
  { label: "121〜180日", n: 257, power: 52.0, gain: 2.45, gainPct: 5.0, max: 4.9 },
  { label: "181〜365日", n: 786, power: 84.0, gain: 3.71, gainPct: 4.8, max: 9.9 },
  { label: "366日〜", n: 1295, power: 112.0, gain: 4.99, gainPct: 4.9, max: 17.3 }
]);


// ---- 2026-12-02 に集計した数字（本番の全2,650王国ページに出ていた値：総力・この30日の動きは 12/1〜12/2 時点、上位5同盟・上位10人は各ページの見出しの日付の時点）----
export const REPORT_DATE_2026_12 = "2026-12-02";
const SOURCE_NOTE_2026_12 = `<p class="rnote">データ：EagleEye の全2,650王国の集計（${REPORT_DATE_2026_12} 時点）。EagleEye はキングショットの非公式サービスです。</p>`;
// 「この30日でいちばん伸びた項目」（王国ページの「この30日の動き」）を開設日数ごとに数えたもの。
export const GROWTH_PARTS_2026_12 = Object.freeze([
  { label: "〜90日", n: 116, soldier: 98, research: 0, pet: 16, building: 0, other: 2, powerMed: 51.1, powerDown: 0 },
  { label: "91〜180日", n: 318, soldier: 255, research: 0, pet: 63, building: 0, other: 0, powerMed: 24.5, powerDown: 4 },
  { label: "181〜365日", n: 794, soldier: 125, research: 559, pet: 97, building: 11, other: 2, powerMed: 19.1, powerDown: 86 },
  { label: "366〜500日", n: 694, soldier: 172, research: 359, pet: 116, building: 36, other: 11, powerMed: 20.1, powerDown: 109 },
  { label: "501日〜", n: 660, soldier: 76, research: 449, pet: 14, building: 95, other: 26, powerMed: 16.9, powerDown: 115 }
]);
export const GROWTH_PARTS_TOTAL_2026_12 = Object.freeze({ n: 2582, research: 1367, soldier: 728, pet: 306, building: 142, hero: 32, gem: 6, gear: 3, powerMed: 20.8, powerDown: 314, powerN: 2560, young: 434, youngSoldier: 353, older: 2148, olderResearch: 1367 });
// 上位5同盟の同盟総力の合計のうち、1位の同盟の割合（同じ時点の数字どうし）と、上位10人のうち1位の同盟の人数。
export const ALLIANCE_CONCENTRATION_2026_12 = Object.freeze([
  { label: "〜90日", n: 133, shareMed: 25.4, shareP90: 29.2, half: 0, ratioMed: 1.13, top10Med: 5, top10Six: 40 },
  { label: "91〜180日", n: 318, shareMed: 27.0, shareP90: 32.1, half: 0, ratioMed: 1.14, top10Med: 5, top10Six: 113 },
  { label: "181〜365日", n: 794, shareMed: 30.3, shareP90: 39.4, half: 11, ratioMed: 1.17, top10Med: 5, top10Six: 328 },
  { label: "366〜500日", n: 694, shareMed: 35.2, shareP90: 56.2, half: 112, ratioMed: 1.24, top10Med: 5, top10Six: 341 },
  { label: "501日〜", n: 660, shareMed: 39.3, shareP90: 60.5, half: 152, ratioMed: 1.32, top10Med: 6, top10Six: 335 }
]);
export const ALLIANCE_CONCENTRATION_TOTAL_2026_12 = Object.freeze({ n: 2599, shareMed: 31.5, shareP90: 50.8, half: 275, ratioMed: 1.2, top10Six: 1157 });


// ---- 2026-12-02 集計（2）：KvK シーズン24（/kvk/s24 の全組み合わせ）と、全王国ページの秘境の試練の表（2026-11-29 ごろ取得の記録）----
export const KVK_S24 = Object.freeze({ season: 24, pairs: 1250, solo: 8, compared: 897, noData: 353, sweep: 242, even: 104, decided: 793, powerTie: 9, powerLeaderAlsoMystic: 342, powerLeaderBehind: 442, powerLeaderBehind20: 214, avgPowerRatio: 1.22, ageGapMed: 11, repeat: 0, sameSideBoth: 1407, sameSide: 829 });
// 1位の記録と上位10人の平均（種類ごと・真ん中の王国）。lone＝1位が全王国の上位10%なのに、上位10人の平均は真ん中より下の王国。
export const MYSTIC_TOP_GAP = Object.freeze([
  { label: "闘技場", n: 1852, medBest: "74-3", medAvg: "62-6", gapMed: 96, gapP90: 172, ratio: 85.9, top10: 186, lone: 3, rho: 0.935 },
  { label: "生命の森", n: 1776, medBest: "32-8", medAvg: "27-4", gapMed: 48, gapP90: 93, ratio: 84.5, top10: 178, lone: 1, rho: 0.940 },
  { label: "水晶鉱山", n: 1852, medBest: "38-2", medAvg: "31-1", gapMed: 60, gapP90: 104, ratio: 83.0, top10: 186, lone: 1, rho: 0.902 },
  { label: "知識の枢軸", n: 1852, medBest: "32-1", medAvg: "27-4", gapMed: 43, gapP90: 81, ratio: 85.8, top10: 186, lone: 1, rho: 0.919 },
  { label: "溶岩要塞", n: 1852, medBest: "43-7", medAvg: "38-9", gapMed: 51, gapP90: 88, ratio: 88.0, top10: 186, lone: 2, rho: 0.891 },
  { label: "輝光の塔", n: 1852, medBest: "80-3", medAvg: "68-2", gapMed: 108, gapP90: 190, ratio: 85.7, top10: 186, lone: 3, rho: 0.944 }
]);
// 6種類すべての記録がある1,776王国で、種類どうしの順位の相関（1位の記録）と、王国ごとの得意・不得意。
export const MYSTIC_PAIRS = Object.freeze([
  ["闘技場", "輝光の塔", 0.977], ["生命の森", "輝光の塔", 0.962], ["水晶鉱山", "溶岩要塞", 0.961], ["闘技場", "生命の森", 0.925], ["闘技場", "知識の枢軸", 0.893],
  ["知識の枢軸", "輝光の塔", 0.886], ["水晶鉱山", "輝光の塔", 0.85], ["溶岩要塞", "輝光の塔", 0.833], ["生命の森", "知識の枢軸", 0.823], ["闘技場", "水晶鉱山", 0.822],
  ["生命の森", "水晶鉱山", 0.82], ["生命の森", "溶岩要塞", 0.806], ["闘技場", "溶岩要塞", 0.805], ["水晶鉱山", "知識の枢軸", 0.728], ["知識の枢軸", "溶岩要塞", 0.706]
]);
export const MYSTIC_SPREAD = Object.freeze({ n: 1776, spreadMed: 23.1, wide: 107, best: { "知識の枢軸": 405, "溶岩要塞": 399, "生命の森": 383, "水晶鉱山": 300, "闘技場": 227, "輝光の塔": 62 } });
const SOURCE_NOTE_2026_12B = `<p class="rnote">データ：EagleEye の KvK シーズン24の組み合わせと全王国の集計（${REPORT_DATE_2026_12} 時点・秘境の試練は 2026-11-29 ごろの記録）。EagleEye はキングショットの非公式サービスです。</p>`;
// 秘境の試練の種類ごとに効く育成（/guides/mystic-trial と同じ）
const MYSTIC_GROWTH = { "闘技場": "英雄・英雄装備", "生命の森": "ペット", "水晶鉱山": "領主宝石", "知識の枢軸": "研究", "溶岩要塞": "領主装備", "輝光の塔": "すべて（総合）" };

const bar = (label, value, max, text) => `<div class="rbar"><span>${esc(label)}</span><i style="width:${Math.max(2, Math.round(value / max * 100))}%"></i><b>${esc(text)}</b></div>`;
const kLink = kid => `<a href="/k/${kid}">王国${kid}</a>`;

function body1() {
  const rows = MYSTIC_STATS.map(s => `<tr><th>${esc(s.label)}</th><td>${esc(st(s.p50))}</td><td>${esc(st(s.p90))}</td><td>${esc(st(s.p99))}</td><td><b>${esc(st(s.max))}</b></td><td>${nf(s.n)}</td></tr>`).join("");
  const rs = MYSTIC_STATS.find(s => s.key === "radiant_spire");
  return `<p>秘境の試練は、闘技場・生命の森・水晶鉱山・知識の枢軸・溶岩要塞・輝光の塔の6種類のステージを進めていく PvE です。EagleEye は、各王国の上位10人の記録を集めています。この記事では、そのうち<b>各王国の1位の記録</b>が全体でどこまで進んでいるかを、種類ごとにまとめました。記録は「章-ステージ」（1章は10ステージ）で書いています。</p>
<h2>種類ごとの分布（各王国の1位の記録）</h2>
<div class="rtable"><table><thead><tr><th>種類</th><th>真ん中の王国</th><th>上位10%</th><th>上位1%</th><th>いちばん先</th><th>王国数</th></tr></thead><tbody>${rows}</tbody></table></div>
<p>「真ん中の王国」は、記録の順に並べてちょうど真ん中の王国の1位の記録です。たとえば輝光の塔では、半分の王国の1位が ${esc(st(rs.p50))} より先まで進んでいて、上位10%の王国は ${esc(st(rs.p90))} を超えています。いちばん先は ${esc(st(rs.max))} です。</p>
<h2>種類によって進み方が違う</h2>
<p>闘技場と輝光の塔は、真ん中の王国でも60章を超えています。生命の森と知識の枢軸は20〜30章台です。種類によって進みやすさが違うので、<b>種類をまたいで数字の大きさを比べることはできません</b>。王国どうしを比べるときは、同じ種類どうしで比べてください。</p>
<h2>開設日数による違い（各王国の1位の記録の平均）</h2>
${MYSTIC_STATS.map(s => bar(s.label + "（〜180日）", s.le180, s.max, st(s.le180)) + bar(s.label + "（181〜365日）", s.d181, s.max, st(s.d181)) + bar(s.label + "（366日〜）", s.gt365, s.max, st(s.gt365))).join("")}
<p>どの種類でも、開設から時間がたった王国ほど1位の記録は先に進んでいます。開設180日以内の王国と366日以上の王国では、輝光の塔の平均で ${esc(st(rs.le180))} と ${esc(st(rs.gt365))} の差があります。<b>自分の王国の記録を見るときは、開設日数が近い王国と比べる</b>のがおすすめです。王国ページでは、全王国の中での順位を種類ごとに出しています。</p>
<p class="rlinks">自分の王国の記録：<a href="/kingdoms">王国一覧</a>から王国を選ぶと、「秘境の試練（強さの目安）」の欄で見られます。</p>`;
}

function body2() {
  const ex = COHORT_EXAMPLES.map(e => `<tr><td>${kLink(e.kid)}</td><td>${e.age}日</td><td>${(e.power / 1e9).toFixed(1)}B<small>（${e.powerRank}位）</small></td><td>${esc(st(e.v))}<small>（${e.mysticRank}位）</small></td></tr>`).join("");
  const rhos = MYSTIC_STATS.map(s => bar(s.label, s.rho, 1, s.rho.toFixed(2))).join("");
  return `<p>キングショットの「総力」は、兵士の数や段階、建物、研究、装備、英雄などの点数を足した数字です。兵士の数や建物の強化でも大きく増えるので、<b>総力は強さとそのまま比例はしません</b>。では、王国の総力と、育成の差が出やすいと言われる秘境の試練の記録は、どれくらい関係しているのでしょうか。EagleEye のデータで確かめました。</p>
<h2>全王国で見ると：関係はある</h2>
<p>全王国について、総力の順位と、秘境の試練の1位の記録の順位の関係（順位の相関係数。1に近いほど順位がそろう）を計算しました。</p>
${rhos}
<p>どの種類も 0.66〜0.74 で、<b>総力が大きい王国ほど秘境の試練も進んでいる傾向は、はっきりあります</b>。ただしこれには、開設から長い王国ほど総力も記録も大きい、という時間の影響が強く入っています。</p>
<h2>開設時期をそろえても：関係はあるが、例外が多い</h2>
<p>開設${COHORT.from}〜${COHORT.to}日の王国（${COHORT.n}王国）だけで、輝光の塔を比べ直しました。相関係数は ${COHORT.rho.toFixed(2)} で、やはり関係はあります。一方で、輝光の塔の1位の記録が上位10%に入る${COHORT.mysticTop10}王国のうち<b>${COHORT.mysticTop10PowerBelowMedian}王国は、総力が下半分</b>でした。同じ時期の王国の中で、総力では目立たないのに、トップの記録は上位にいる王国があるということです。</p>
<div class="rtable"><table><thead><tr><th>王国</th><th>開設</th><th>総力（${COHORT.n}王国中）</th><th>輝光の塔の1位（${COHORT.n}王国中）</th></tr></thead><tbody>${ex}</tbody></table></div>
<p>上の3王国は総力が400位台なのに、輝光の塔の1位の記録は50位前後です。下の3王国は総力が上位なのに、記録は300位前後です。</p>
<h2>読み方の注意</h2>
<ul><li>王国の総力は<b>王国全体の合計</b>、秘境の試練の1位の記録は<b>その王国のトップ1人</b>の記録です。比べているものの大きさが違います。</li>
<li>KvK や聖剣争奪は、集結を主催するトップ層の強さで決まりやすいと言われます。そのため EagleEye では、王国どうしを比べるときに総力より秘境の試練の1位の記録を重く見ています。</li>
<li>どちらの数字も「目安」です。勝敗を予想するものではありません。</li></ul>`;
}

function body3() {
  const k = KVK_S23;
  return `<p>KvK シーズン${k.season}の全${nf(k.pairs)}組について、組み合わせごとに秘境の試練の6種類の1位の記録を比べました（EagleEye の <a href="/kvk/s${k.season}">KvK 組み合わせ</a>と同じ比べ方です）。あわせて、どちらの王国の総力が大きいかとの関係も見ました。</p>
<h2>組み合わせの内訳</h2>
${bar("6種類すべてで片方が上（6-0）", k.sweep, k.pairs, nf(k.sweep) + "組")}${bar("3-3 の互角", k.even, k.pairs, nf(k.even) + "組")}${bar("差が1種類以内（3-3 を含む）", k.close, k.pairs, nf(k.close) + "組")}
<p>全${nf(k.pairs)}組のうち、6種類すべてで片方の王国が上回っている組が${nf(k.sweep)}組（${pct(k.sweep, k.pairs)}）ありました。3-3 の互角は${nf(k.even)}組（${pct(k.even, k.pairs)}）です。</p>
<h2>総力が大きい王国は、秘境の試練でも上か</h2>
<p>3-3 以外の${nf(k.decided)}組で、総力が大きい方の王国が、秘境の試練でも上回っていたかを数えました。</p>
${bar("総力が大きい方が、秘境の試練でも上", k.powerLeaderAlsoMystic, k.decided, `${nf(k.powerLeaderAlsoMystic)}組（${pct(k.powerLeaderAlsoMystic, k.decided)}）`)}${bar("総力が小さい方が、秘境の試練で上", k.powerLeaderBehind, k.decided, `${nf(k.powerLeaderBehind)}組（${pct(k.powerLeaderBehind, k.decided)}）`)}
<p><b>総力が大きい方が秘境の試練でも上だった組は、半分に届きませんでした</b>（${pct(k.powerLeaderAlsoMystic, k.decided)}）。総力に2割以上の差があるのに、総力が小さい方が秘境の試練で上回っていた組も${nf(k.powerLeaderBehind20)}組ありました。</p>
<p>組み合わせの2王国は、総力の差が平均${k.avgPowerRatio}倍と、全王国の中での差よりずっと近い王国どうしです。全王国で見たとき（<a href="/reports/power-vs-mystic-2026-11">総力と秘境の試練の関係</a>）は総力と記録に関係がありましたが、<b>総力が近い王国どうしでは、総力の大小からトップ層の記録の差はほとんど分からない</b>結果になりました。</p>
<h2>読み方の注意</h2>
<ul><li>総力は ${REPORT_DATE} 時点、秘境の試練は 11/3〜11/7 ごろの記録です。KvK の最中の数字ではありません。</li>
<li>KvK の勝敗は、準備フェーズのポイントや戦闘フェーズの王城の取り合いで決まり、秘境の試練の記録で決まるわけではありません。この記事は勝敗を予想するものではなく、比べ方の目安を示すものです。</li></ul>
<p class="rlinks"><a href="/kvk/s${k.season}">KvK シーズン${k.season}の全組み合わせを見る</a></p>`;
}

function body4() {
  const maxPct = Math.max(...GROWTH_BUCKETS.map(b => b.gainPct));
  const rows = GROWTH_BUCKETS.map(b => `<tr><th>${esc(b.label)}</th><td>${nf(b.n)}</td><td>${b.power.toFixed(1)}B</td><td>${b.gain.toFixed(2)}B</td><td><b>${b.gainPct.toFixed(1)}%</b></td><td>${b.max.toFixed(1)}B</td></tr>`).join("");
  return `<p>新しい王国は、開設からどれくらいのペースで総力が増えていくのでしょうか。集計時点（2026年11月）の2,621王国を開設日数で分けて、7日間の総力の増え方を比べました。</p>
<h2>開設日数ごとの7日間の総力増加（平均）</h2>
${GROWTH_BUCKETS.map(b => bar(b.label, b.gainPct, maxPct, b.gainPct.toFixed(1) + "%")).join("")}
<div class="rtable"><table><thead><tr><th>開設日数</th><th>王国数</th><th>総力（平均）</th><th>7日間の増加（平均）</th><th>増加の割合</th><th>増加が一番多い王国</th></tr></thead><tbody>${rows}</tbody></table></div>
<h2>分かったこと</h2>
<ul><li><b>開設30日以内の王国は、1週間で総力が平均46%増えています</b>。この時期は総力そのものがまだ小さい（平均14.6B）ので、同じくらいの量が増えても割合は大きくなります。</li>
<li>31〜60日で9%、61日以降は<b>5〜6%前後でほぼ一定</b>になります。</li>
<li>増える量（B）は、古い王国ほど大きくなります（366日以上で平均約5.0B）。総力そのものが大きいので、割合は同じくらいでも量は増えます。</li>
<li>開設180日以内では、増加の量は0〜30日（平均3.39B）と91〜120日（平均3.35B）が多めでした。</li></ul>
<h2>読み方の注意</h2>
<ul><li>「7日間の総力増加」は MightPulse の値です。集計した2,621王国にマイナスの値は1つもありませんでした。つまりこの値は<b>増えた分の合計で、減った分は差し引かれていません</b>（総力そのものは、兵士を失うなどで減ります）。</li>
<li>総力は強さとそのまま比例しません。増え方が速い王国が強いとは限りません（<a href="/reports/power-vs-mystic-2026-11">総力と秘境の試練の関係</a>）。</li></ul>
<p class="rlinks">今週伸びている王国は <a href="/kingdoms">王国一覧</a> の「王国ランキング」で見られます。</p>`;
}


function body5() {
  const T = GROWTH_PARTS_TOTAL_2026_12;
  const rows = GROWTH_PARTS_2026_12.map(b => `<tr><th>${esc(b.label)}</th><td>${nf(b.n)}</td><td>${pct(b.soldier, b.n)}</td><td>${pct(b.research, b.n)}</td><td>${pct(b.pet, b.n)}</td><td>${pct(b.building, b.n)}</td><td>${pct(b.other, b.n)}</td></tr>`).join("");
  const rows2 = GROWTH_PARTS_2026_12.map(b => `<tr><th>${esc(b.label)}</th><td>+${b.powerMed.toFixed(1)}%</td><td>${nf(b.powerDown)}王国（${pct(b.powerDown, b.n)}）</td></tr>`).join("");
  return `<p>王国ページの「この30日の動き」には、総力の内訳（兵士戦力・研究戦力・建築戦力・ペット戦力・英雄戦力・領主装備戦力・領主宝石戦力）のうち、<b>30日前と比べていちばん伸びた項目</b>を出しています。全王国のこの項目を開設日数ごとに数えると、王国の成長の段階によって、伸びる中身がはっきり変わることが分かりました。</p>
<h2>開設日数ごとの「いちばん伸びた項目」</h2>
${GROWTH_PARTS_2026_12.map(b => bar(b.label + "：兵士戦力", b.soldier, b.n, pct(b.soldier, b.n)) + bar(b.label + "：研究戦力", b.research, b.n, pct(b.research, b.n))).join("")}
<div class="rtable"><table><thead><tr><th>開設日数</th><th>王国数</th><th>兵士戦力</th><th>研究戦力</th><th>ペット戦力</th><th>建築戦力</th><th>その他</th></tr></thead><tbody>${rows}</tbody></table></div>
<p>割合は、その開設日数の王国のうち、その項目が「いちばん伸びた項目」だった王国の割合です。「その他」は英雄戦力・領主装備戦力・領主宝石戦力。</p>
<h2>分かったこと</h2>
<ul><li><b>開設180日以内の王国では、兵士戦力がいちばん伸びた王国が${pct(T.youngSoldier, T.young)}</b>（${nf(T.young)}王国中${nf(T.youngSoldier)}王国）。研究戦力がいちばん伸びた王国は1つもありませんでした。</li>
<li><b>開設181日を過ぎると、研究戦力がいちばん伸びた王国が多数になります</b>（${nf(T.older)}王国中${nf(T.olderResearch)}王国・${pct(T.olderResearch, T.older)}）。とくに181〜365日では${pct(559, 794)}です。</li>
<li>開設501日を過ぎた王国では、建築戦力がいちばん伸びた王国が${pct(95, 660)}と、ほかの時期より多くなっています。</li>
<li>ペット戦力は、開設500日までの王国で一定の割合（12〜20%）を占めますが、501日を過ぎると${pct(14, 660)}まで減ります。</li></ul>
<p>どの段階の王国が何に力を入れているかの目安になります。ただし、これは「王国全体の合計」の動きで、一人ひとりの育成のおすすめではありません。</p>
<h2>30日で総力はどれくらい増えた？</h2>
<div class="rtable"><table><thead><tr><th>開設日数</th><th>30日の総力の増え方（真ん中の王国）</th><th>30日で総力が減った王国</th></tr></thead><tbody>${rows2}</tbody></table></div>
<p>全体では、真ん中の王国の総力は30日で+${T.powerMed}%でした。一方で、<b>${nf(T.powerN)}王国中${nf(T.powerDown)}王国（${pct(T.powerDown, T.powerN)}）は30日前より総力が減っていました</b>。減った王国は開設181日以降に集中していて、開設90日以内では0でした。古い王国ほど、30日で総力が減った王国の割合が大きくなっています。</p>
<h2>読み方の注意</h2>
<ul><li>「いちばん伸びた項目」は、30日前と比べた<b>増え方の割合（%）</b>で選んでいます。もとの値が小さい項目は、少し増えただけでも割合が大きくなります。量（B）がいちばん増えた項目とは限りません。</li>
<li>新しい項目が解放される時期（<a href="/kingdom-timeline">王国タイムライン</a>）によって、伸びる項目は変わります。開設日数は目安で、王国によって前後します。</li>
<li>総力とその内訳は規模の数字で、強さとそのまま比例しません（<a href="/reports/power-vs-mystic-2026-11">総力と秘境の試練の関係</a>）。</li>
<li>30日分の記録がない王国（開設して間もない王国など）は数えていません。</li></ul>
<p class="rlinks">自分の王国の「この30日の動き」は <a href="/kingdoms">王国一覧</a> から王国を選ぶと見られます。</p>`;
}

function body6() {
  const T = ALLIANCE_CONCENTRATION_TOTAL_2026_12;
  const maxShare = Math.max(...ALLIANCE_CONCENTRATION_2026_12.map(b => b.shareMed));
  const rows = ALLIANCE_CONCENTRATION_2026_12.map(b => `<tr><th>${esc(b.label)}</th><td>${nf(b.n)}</td><td><b>${b.shareMed.toFixed(1)}%</b></td><td>${b.shareP90.toFixed(1)}%</td><td>${nf(b.half)}王国（${pct(b.half, b.n)}）</td><td>${b.ratioMed.toFixed(2)}倍</td><td>${pct(b.top10Six, b.n)}</td></tr>`).join("");
  return `<p>王国の中で、力は1つの同盟に集まっているのでしょうか。それとも、いくつかの同盟に分かれているのでしょうか。各王国の<b>同盟総力の上位5同盟</b>と<b>個人総力の上位10人</b>を使って、全王国で比べました。</p>
<h2>上位5同盟のうち、1位の同盟の割合</h2>
<p>上位5同盟の同盟総力の合計を100%として、1位の同盟が何%を占めるかを、開設日数ごとに比べました（真ん中の王国の値）。5同盟が同じ大きさなら20%です。</p>
${ALLIANCE_CONCENTRATION_2026_12.map(b => bar(b.label, b.shareMed, maxShare, b.shareMed.toFixed(1) + "%")).join("")}
<div class="rtable"><table><thead><tr><th>開設日数</th><th>王国数</th><th>1位の割合（真ん中）</th><th>1位の割合（上位10%）</th><th>1位が半分以上の王国</th><th>1位÷2位（真ん中）</th><th>上位10人のうち6人以上が1位の同盟</th></tr></thead><tbody>${rows}</tbody></table></div>
<h2>分かったこと</h2>
<ul><li><b>古い王国ほど、1位の同盟に力が集まっています</b>。真ん中の王国の1位の割合は、開設90日以内で${ALLIANCE_CONCENTRATION_2026_12[0].shareMed}%、501日以降で${ALLIANCE_CONCENTRATION_2026_12[4].shareMed}%でした。</li>
<li><b>1位の同盟が上位5同盟の半分以上を占める王国</b>は、開設180日以内では1つもありませんでしたが、366〜500日で${pct(112, 694)}、501日以降で${pct(152, 660)}ありました。全体では${nf(T.n)}王国中${nf(T.half)}王国です。</li>
<li>1位と2位の同盟総力の差も、古い王国ほど大きくなります（真ん中の王国で1.13倍→1.32倍）。</li>
<li>個人の上位10人のうち6人以上が1位の同盟に入っている王国は、開設90日以内で${pct(40, 133)}、501日以降で${pct(335, 660)}でした。</li></ul>
<h2>読み方の注意</h2>
<ul><li>割合は<b>上位5同盟の合計の中で</b>の割合で、王国の総力全体に対する割合ではありません。</li>
<li>同盟総力・個人総力は規模の数字で、強さとそのまま比例しません。1位の同盟の割合が大きい王国が強い、という意味ではありません。</li>
<li>上位5同盟と上位10人は、王国ページに出ている同じ時点の数字どうしで比べています（多くの王国は毎月取り直し）。同盟タグがない人は、1位の同盟の人数に数えていません。</li>
<li>開設日数が分からない王国（開設直後の王国など）は、開設日数ごとの表に入れていません。</li></ul>
<p class="rlinks">各王国の上位5同盟は <a href="/kingdoms">王国一覧</a> から王国を選ぶと見られます。同盟どうしをくわしく比べるには <a href="/alliance/compare">同盟比較</a>（無料登録）を使えます。</p>`;
}


function body7() {
  const k = KVK_S24, o = KVK_S23;
  const dec24 = k.powerLeaderAlsoMystic + k.powerLeaderBehind;
  const rows = [
    ["6種類すべてで片方が上（6-0）", pct(o.sweep, o.pairs), pct(k.sweep, k.compared)],
    ["3-3 の互角", pct(o.even, o.pairs), pct(k.even, k.compared)],
    ["総力が大きい方が、秘境の試練でも上", pct(o.powerLeaderAlsoMystic, o.decided), pct(k.powerLeaderAlsoMystic, dec24)],
    ["総力に2割以上の差があるのに、小さい方が上", pct(o.powerLeaderBehind20, o.decided), pct(k.powerLeaderBehind20, dec24)],
    ["2王国の総力の差（平均）", o.avgPowerRatio + "倍", k.avgPowerRatio + "倍"]
  ].map(([a, b, c]) => `<tr><th>${esc(a)}</th><td>${esc(b)}</td><td><b>${esc(c)}</b></td></tr>`).join("");
  return `<p>KvK シーズン${k.season}の全${nf(k.pairs)}組を、秘境の試練の6種類の1位の記録で比べました（EagleEye の <a href="/kvk/s${k.season}">KvK 組み合わせ</a>と同じ比べ方です）。前のシーズン（<a href="/reports/kvk-s23-matchups">シーズン23の分析</a>）と並べています。</p>
<p>両方の王国に記録がそろっている<b>${nf(k.compared)}組</b>を比べました。記録がないのは、開設280日未満の王国どうしの${nf(k.noData)}組です。</p>
<h2>組み合わせの内訳</h2>
${bar("6種類すべてで片方が上（6-0）", k.sweep, k.compared, `${nf(k.sweep)}組（${pct(k.sweep, k.compared)}）`)}${bar("3-3 の互角", k.even, k.compared, `${nf(k.even)}組（${pct(k.even, k.compared)}）`)}
<p>6種類すべてで片方が上回る組が<b>4組に1組</b>あり、互角（3-3）は1割ほどでした。シーズン23とほぼ同じ割合です。</p>
<h2>総力が大きい王国は、秘境の試練でも上か</h2>
${bar("総力が大きい方が、秘境の試練でも上", k.powerLeaderAlsoMystic, dec24, `${nf(k.powerLeaderAlsoMystic)}組（${pct(k.powerLeaderAlsoMystic, dec24)}）`)}${bar("総力が小さい方が、秘境の試練で上", k.powerLeaderBehind, dec24, `${nf(k.powerLeaderBehind)}組（${pct(k.powerLeaderBehind, dec24)}）`)}
<p>互角と総力が同じ組を除いた${nf(dec24)}組で、<b>総力が大きい方が秘境の試練でも上だったのは${pct(k.powerLeaderAlsoMystic, dec24)}</b>。シーズン23（${pct(o.powerLeaderAlsoMystic, o.decided)}）に続いて、半分に届きませんでした。総力が近い王国どうしの組み合わせでは、総力の大小からトップ層の記録の差は分かりません。</p>
<h2>シーズン23との比較</h2>
<div class="rtable"><table><thead><tr><th></th><th>シーズン23</th><th>シーズン24</th></tr></thead><tbody>${rows}</tbody></table></div>
<ul><li><b>2王国の総力の差は、シーズン23の平均${o.avgPowerRatio}倍から${k.avgPowerRatio}倍に縮まりました</b>。総力がより近い王国どうしが組まれています。開設日数の差も、真ん中の組で${k.ageGapMed}日です。</li>
<li>シーズン23と同じ相手と組まれた王国は<b>${k.repeat}組</b>でした。</li>
<li>両シーズンで比べられた王国のうち、2シーズン続けて相手より上（または続けて下）だった王国は${pct(k.sameSide, k.sameSideBoth)}でした。相手が変わると、上か下かも入れ替わる王国が4割あります。</li></ul>
<h2>読み方の注意</h2>
<ul><li>秘境の試練は 2026-11-29 ごろの記録、総力は ${REPORT_DATE_2026_12} 時点の数字です。KvK の最中の数字ではありません。</li>
<li>KvK の勝敗は、準備フェーズのポイントと戦闘フェーズの王城の取り合いで決まります。この記事は勝敗を予想するものではありません。</li></ul>
<p class="rlinks"><a href="/kvk/s${k.season}">KvK シーズン${k.season}の全組み合わせを見る</a></p>`;
}

function body8() {
  const rows = MYSTIC_TOP_GAP.map(m => `<tr><th>${esc(m.label)}</th><td>${esc(m.medBest)}</td><td>${esc(m.medAvg)}</td><td>${(m.gapMed / 10).toFixed(1)}章</td><td>${m.ratio.toFixed(1)}%</td><td>${m.lone}／${m.top10}</td></tr>`).join("");
  const maxGap = Math.max(...MYSTIC_TOP_GAP.map(m => m.gapMed));
  const rho = MYSTIC_TOP_GAP.map(m => m.rho);
  return `<p>王国ページの秘境の試練の表には、種類ごとに<b>1位の記録</b>と<b>上位10人の平均</b>を出しています。1位の記録だけが飛び抜けている王国はどれくらいあるのでしょうか。記録がある全${nf(MYSTIC_TOP_GAP[0].n)}王国で比べました。</p>
<h2>1位と上位10人の平均の差（真ん中の王国）</h2>
${MYSTIC_TOP_GAP.map(m => bar(m.label, m.gapMed, maxGap, (m.gapMed / 10).toFixed(1) + "章")).join("")}
<div class="rtable"><table><thead><tr><th>種類</th><th>1位の記録</th><th>上位10人の平均</th><th>差</th><th>平均÷1位</th><th>1位だけ強い王国</th></tr></thead><tbody>${rows}</tbody></table></div>
<p>「1位だけ強い王国」は、1位の記録が全王国の上位10%に入っているのに、上位10人の平均は真ん中より下の王国の数です（右は、1位が上位10%に入っている王国の数）。</p>
<h2>分かったこと</h2>
<ul><li><b>上位10人の平均は、1位の記録の83〜88%</b>でした。差は、闘技場と輝光の塔で約10章、ほかの4種類で4〜6章です。</li>
<li><b>1位だけが強い王国は、ほとんどありません</b>。1位が全王国の上位10%に入っている王国（種類ごとに約180王国）のうち、上位10人の平均が真ん中より下だったのは、どの種類でも1〜3王国でした。</li>
<li>1位の記録の順位と上位10人の平均の順位の相関は、${Math.min(...rho).toFixed(2)}〜${Math.max(...rho).toFixed(2)}と非常に強い関係でした。<b>1位の記録が高い王国は、上位10人全体も高い</b>と言えます。</li></ul>
<p>EagleEye の KvK の組み合わせ比較は、1位の記録で王国どうしを比べています。この結果から、1位の記録は「1人だけの数字」ではなく、王国のトップ層全体の目安として使えます。</p>
<h2>読み方の注意</h2>
<ul><li>記録は「章-ステージ」（1章は10ステージ）。種類によって進み方が違うので、種類をまたいで比べることはできません。</li>
<li>秘境の試練の記録は育成の目安で、王国全体の強さを表すものではありません。</li></ul>
<p class="rlinks">自分の王国の1位と上位10人の平均は <a href="/kingdoms">王国一覧</a> から王国を選ぶと見られます。</p>`;
}

function body9() {
  const sp = MYSTIC_SPREAD;
  const rows = MYSTIC_PAIRS.map(([a, b, r]) => `<tr><th>${esc(a)} × ${esc(b)}</th><td><b>${r.toFixed(2)}</b></td><td>${esc(MYSTIC_GROWTH[a])} ／ ${esc(MYSTIC_GROWTH[b])}</td></tr>`).join("");
  const bestRows = Object.entries(sp.best).map(([k, v]) => bar(k, v, sp.n, `${nf(v)}王国（${pct(v, sp.n)}）`)).join("");
  return `<p>秘境の試練の6種類は、それぞれ効く育成が違います（<a href="/guides/mystic-trial">秘境の試練とは？</a>）。闘技場は英雄、生命の森はペット、水晶鉱山は領主宝石、知識の枢軸は研究、溶岩要塞は領主装備、輝光の塔はすべてです。王国の1位の記録は、種類どうしでどれくらいそろっているのでしょうか。6種類すべての記録がある${nf(sp.n)}王国で調べました。</p>
<h2>種類どうしの順位の相関（1位の記録）</h2>
<div class="rtable"><table><thead><tr><th>組み合わせ</th><th>相関</th><th>効く育成</th></tr></thead><tbody>${rows}</tbody></table></div>
<p>相関は1に近いほど、片方が上位の王国はもう片方も上位、という関係が強いことを表します。</p>
<h2>分かったこと</h2>
<ul><li><b>闘技場と輝光の塔の相関は0.98</b>で、6種類の中でいちばん強い関係でした。どちらも英雄が効く種類です。</li>
<li><b>水晶鉱山（領主宝石）と溶岩要塞（領主装備）は0.96</b>。領主の宝石と装備は、そろって育っています。</li>
<li><b>知識の枢軸（研究）は、ほかの種類との関係がいちばん弱い</b>種類でした（溶岩要塞と0.71、水晶鉱山と0.73）。研究の進み方は、装備や宝石とは別に王国ごとの差が出ます。</li>
<li>どの組み合わせも0.7以上で、ある種類が強い王国は、ほかの種類もおおむね強い関係です。</li></ul>
<h2>王国ごとの得意・不得意</h2>
<p>王国ごとに、6種類の中で全王国の中の順位がいちばん良い種類（得意な種類）を数えました。</p>
${bestRows}
<p>得意な種類は知識の枢軸・溶岩要塞・生命の森がそれぞれ2割強で、輝光の塔が得意な種類になる王国は${pct(sp.best["輝光の塔"], sp.n)}だけでした。輝光の塔はすべての育成が効くので、ほかの種類の平均に近い順位になります。</p>
<p>得意な種類と苦手な種類の順位の差は、真ん中の王国で全王国の${sp.spreadMed}%ぶんでした。差が50%ぶん以上ある「得意・不得意がはっきりした王国」は${nf(sp.wide)}王国（${pct(sp.wide, sp.n)}）です。</p>
<h2>読み方の注意</h2>
<ul><li>王国ごとの1位の記録どうしの比較で、1位の人が種類ごとに違うこともあります。</li>
<li>相関は順位どうしの相関（スピアマンの順位相関）です。</li></ul>
<p class="rlinks">自分の王国の6種類の順位は <a href="/kingdoms">王国一覧</a> から王国を選ぶと見られます。</p>`;
}

export const REPORTS = Object.freeze([
  { slug: "mystic-trial-distribution-2026-11", title: "集計時点の2,621王国の秘境の試練：1位の記録はどこまで進んでいる？", lead: "6種類ごとに、各王国の1位の記録の分布と、開設日数による違いをまとめました。", findings: ["真ん中の王国の1位の記録は、輝光の塔で70-1、闘技場で66-8。生命の森（26-9）・知識の枢軸（29-2）は進みが遅い。", "開設180日以内と366日以上の王国では、輝光の塔の1位の平均が34-8と84-6で大きく違う。比べるなら開設日数が近い王国どうしで。"], body: body1 },
  { slug: "power-vs-mystic-2026-11", title: "総力と秘境の試練は比例する？ 同じ時期の王国で比べてみた", lead: "王国の総力と、秘境の試練の1位の記録の関係を、全王国と開設時期をそろえた王国で確かめました。", findings: ["順位の相関は全王国で0.66〜0.74、開設500〜600日の王国だけでも0.69。関係はあるが比例ではない。", "輝光の塔の1位の記録が上位10%の52王国のうち、7王国は総力が下半分。総力400位台で記録は50位前後の王国もある。"], body: body2 },
  { slug: "kvk-s23-matchups", title: "KvK シーズン23の組み合わせ分析：総力が大きい王国は秘境の試練でも上か", lead: "全1,219組で秘境の試練の6種類を比べ、総力の大小との関係を数えました。", findings: ["総力が大きい方が秘境の試練でも上だった組は44.8%（1,073組中481組）。半分に届かない。", "6種類すべてで片方が上の組が319組（26.2%）、3-3の互角は146組（12%）。"], body: body3 },
  { slug: "young-kingdom-growth-2026-11", title: "新しい王国はどれくらい伸びる？ 開設日数ごとの総力の増え方", lead: "集計時点の2,621王国を開設日数で分けて、7日間の総力の増え方を比べました。", findings: ["開設30日以内の王国は、1週間で総力が平均46%増える。31〜60日で9%、61日以降は5〜6%前後で落ち着く。", "増える量は古い王国ほど大きい（366日以上で平均約5.0B）。"], body: body4 },
  { slug: "power-growth-breakdown-2026-12", date: REPORT_DATE_2026_12, note: SOURCE_NOTE_2026_12, title: "この30日で総力のどこが伸びた？ 開設日数ごとの違い", lead: "全王国の「この30日でいちばん伸びた項目」を開設日数ごとに数え、成長の段階で伸びる中身がどう変わるかをまとめました。", findings: ["開設180日以内の王国では、兵士戦力がいちばん伸びた王国が81.3%。研究戦力がいちばん伸びた王国は0。", "開設181日を過ぎると研究戦力がいちばん伸びた王国が63.6%と多数になる。", "30日で総力が減った王国は12.3%。開設181日以降に集中していた。"], body: body5 },
  { slug: "alliance-concentration-2026-12", date: REPORT_DATE_2026_12, note: SOURCE_NOTE_2026_12, title: "王国の力は1位の同盟に集まっている？ 上位5同盟と上位10人で比べた", lead: "各王国の上位5同盟の同盟総力と上位10人の所属から、1位の同盟にどれだけ力が集まっているかを開設日数ごとに比べました。", findings: ["上位5同盟のうち1位の同盟の割合（真ん中の王国）は、開設90日以内で25.4%、501日以降で39.3%。古い王国ほど集まっている。", "1位の同盟が上位5同盟の半分以上を占める王国は、開設180日以内では0、501日以降では23.0%。"], body: body6 },
  { slug: "kvk-s24-matchups", date: REPORT_DATE_2026_12, note: SOURCE_NOTE_2026_12B, title: "KvK シーズン24の組み合わせ分析：シーズン23と比べて何が変わった？", lead: "全1,250組を秘境の試練の6種類で比べ、総力との関係と、前のシーズンからの変化をまとめました。", findings: ["総力が大きい方が秘境の試練でも上だった組は43.6%。シーズン23（44.8%）に続いて半分に届かない。", "2王国の総力の差は平均1.38倍から1.22倍に縮まった。同じ相手と組まれた王国は0組。"], body: body7 },
  { slug: "mystic-top-vs-top10-2026-12", date: REPORT_DATE_2026_12, note: SOURCE_NOTE_2026_12B, title: "王国の1位だけが強い？ 秘境の試練の1位と上位10人の平均を比べた", lead: "全1,852王国で、種類ごとに1位の記録と上位10人の平均の差を調べました。", findings: ["上位10人の平均は1位の記録の83〜88%。差は闘技場・輝光の塔で約10章、ほかで4〜6章。", "1位だけが強い王国はほとんどない（1位が上位10%の約180王国のうち、上位10人の平均が真ん中より下は1〜3王国）。"], body: body8 },
  { slug: "mystic-stage-correlation-2026-12", date: REPORT_DATE_2026_12, note: SOURCE_NOTE_2026_12B, title: "秘境の試練の6種類はそろって伸びる？ 種類どうしの関係と王国の得意・不得意", lead: "6種類すべての記録がある1,776王国で、種類どうしの順位の関係と、王国ごとの得意な種類を調べました。", findings: ["闘技場と輝光の塔（どちらも英雄が効く）の相関は0.98、水晶鉱山と溶岩要塞（宝石と装備）は0.96。", "知識の枢軸（研究）はほかの種類との関係がいちばん弱い。得意・不得意がはっきりした王国は6%。"], body: body9 }
]);

export const REPORTS_CSS = `<style>.rmeta{font-size:12px;color:var(--ee-subtext)}.rbar{display:grid;grid-template-columns:minmax(0,9.5em) minmax(0,1fr) auto;gap:8px;align-items:center;font-size:12px;margin:5px 0}.rbar span{color:var(--ee-subtext);overflow-wrap:anywhere}.rbar i{display:block;height:10px;border-radius:5px;background:var(--ee-cyan)}.rbar b{font-size:12px;white-space:nowrap}
.rtable{overflow-x:auto;margin:8px 0}.rtable table{width:100%;border-collapse:collapse;font-size:13px}.rtable th,.rtable td{padding:7px 6px;border-bottom:1px solid var(--ee-border-soft);text-align:left;white-space:nowrap}.rtable thead th{font-size:11px;color:var(--ee-subtext)}.rtable small{color:var(--ee-subtext);font-size:11px;margin-left:2px}
article p,article li{font-size:14px;line-height:1.85}article ul{padding-left:20px}.rnote{margin-top:22px;font-size:11px;color:var(--ee-subtext);line-height:1.7}.rlinks{font-size:13px}.rlist{display:grid;gap:10px}.rcard{display:block;padding:14px;border:1px solid var(--ee-border-soft);border-radius:14px;background:var(--ee-panel);color:var(--ee-text);text-decoration:none}.rcard b{display:block;font-size:15px;line-height:1.5}.rcard small{display:block;margin-top:4px;font-size:12px;color:var(--ee-subtext);line-height:1.6}.rfind{margin:8px 0 0;padding-left:18px;font-size:13px;line-height:1.7}.rcard em{display:block;margin-top:6px;font-style:normal;font-size:12px;color:var(--ee-cyan)}</style>`;

export function renderReportsIndex({ origin = "" } = {}) {
  // 一覧にも主な結論を出す（一覧だけ見ても中身が分かるように・2026-11-16）。
  const list = REPORTS.map(r => `<a class="rcard" href="/reports/${r.slug}"><b>${esc(r.title)}</b><small>${esc(r.lead)}</small>${(r.findings || []).length ? `<ul class="rfind">${r.findings.map(f => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}<em>レポートを読む →</em></a>`).join("");
  const body = `${REPORTS_CSS}<nav class="crumbs"><a href="/">EagleEye</a> › データレポート</nav>
<h1>データレポート</h1><p class="lead">イベントの流れは <a href="/guides">イベントの基本</a> にまとめています。EagleEye が集めたキングショットの全王国のデータから、分かったことをまとめています。攻略記事ではなく、数字とその読み方の記事です。各レポートの主な結論を下に載せています。</p>
<div class="rlist">${list}</div>${SOURCE_NOTE}`;
  // 検索結果向け：レポートの一覧（CollectionPage + ItemList）とパンくず。2026-11-16
  const jsonLd = origin ? { "@context": "https://schema.org", "@graph": [
    { "@type": "CollectionPage", name: "キングショット データレポート", url: origin + "/reports", inLanguage: "ja", isPartOf: { "@type": "WebSite", name: "EagleEye", url: origin + "/" },
      mainEntity: { "@type": "ItemList", itemListElement: REPORTS.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: origin + "/reports/" + x.slug, name: x.title })) } },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "EagleEye", item: origin + "/" }, { "@type": "ListItem", position: 2, name: "データレポート", item: origin + "/reports" }] }
  ] } : null;
  return shell({ title: "キングショット データレポート | EagleEye", description: "キングショット（KingShot）の全王国のデータから分かったこと。秘境の試練の記録の分布、総力との関係、KvKの組み合わせ分析、新しい王国の伸び方、30日で伸びた総力の内訳、1位の同盟への集まり方、KvKシーズン24の組み合わせ、秘境の試練の1位と上位10人、6種類の関係。", canonical: origin + "/reports", body, jsonLd, origin });
}

export function renderReport(slug, { origin = "" } = {}) {
  const r = REPORTS.find(x => x.slug === slug);
  if (!r) return null;
  const others = REPORTS.filter(x => x !== r).map(x => `<li><a href="/reports/${x.slug}">${esc(x.title)}</a></li>`).join("");
  const body = `${REPORTS_CSS}<nav class="crumbs"><a href="/">EagleEye</a> › <a href="/reports">データレポート</a></nav>
<article><h1>${esc(r.title)}</h1><p class="rmeta">${r.date || REPORT_DATE} 公開・EagleEye</p><p class="lead">${esc(r.lead)}</p>
${r.body()}
${r.note || SOURCE_NOTE}</article>
<h2>ほかのレポート</h2><ul>${others}</ul>`;
  const jsonLd = { "@context": "https://schema.org", "@type": "Article", headline: r.title, datePublished: r.date || REPORT_DATE, dateModified: r.date || REPORT_DATE, author: { "@type": "Organization", name: "EagleEye" }, publisher: { "@type": "Organization", name: "EagleEye" }, mainEntityOfPage: origin + "/reports/" + r.slug, inLanguage: "ja" };
  return shell({ title: `${r.title}｜キングショット データレポート | EagleEye`, description: r.lead, canonical: origin + "/reports/" + r.slug, body, jsonLd, origin });
}

export const REPORT_PATHS_FROM_REPORTS = Object.freeze(["/reports", ...REPORTS.map(r => "/reports/" + r.slug)]);
