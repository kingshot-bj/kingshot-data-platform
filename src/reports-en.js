// データレポートの英語版（/en/reports・/en/reports/〇〇）。2026-11-20
// 数字は日本語版（reports.js）と同じ定数を使う。文は英語で書いたもの（辞書で切れ切れに訳さない）。
// 日本語版の文を直したら、ここも同じように直す。
import { shell } from "./public-pages.js";
import { stageLabelFromValue } from "./kvk-mystic.js";
import { REPORTS, REPORTS_CSS, REPORT_DATE, MYSTIC_STATS, COHORT, COHORT_EXAMPLES, KVK_S23, GROWTH_BUCKETS, REPORT_DATE_2026_12, GROWTH_PARTS_2026_12, GROWTH_PARTS_TOTAL_2026_12, ALLIANCE_CONCENTRATION_2026_12, ALLIANCE_CONCENTRATION_TOTAL_2026_12, KVK_S24, MYSTIC_TOP_GAP, MYSTIC_PAIRS, MYSTIC_SPREAD } from "./reports.js";

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const st = v => stageLabelFromValue(Math.round(v)) || "—";
const pct = (a, b) => Math.round(a / b * 1000) / 10 + "%";
const nf = n => Number(n).toLocaleString("en-US");
// 秘境の試練の種類：MightPulse のキーの英語名
const TRIAL_EN = { coliseum: "Coliseum", forest_of_life: "Forest of Life", crystal_cave: "Crystal Cave", knowledge_nexus: "Knowledge Nexus", molten_fort: "Molten Fort", radiant_spire: "Radiant Spire" };
const trial = s => TRIAL_EN[s.key] || s.key;
const ageLabel = label => String(label).replace(/^(\d+)〜(\d+)日$/, "$1–$2 days").replace(/^(\d+)日〜$/, "$1+ days");
const bar = (label, value, max, text) => `<div class="rbar"><span>${esc(label)}</span><i style="width:${Math.max(2, Math.round(value / max * 100))}%"></i><b>${esc(text)}</b></div>`;
const kLink = kid => `<a href="/k/${kid}">Kingdom ${kid}</a>`;

const SOURCE_NOTE = `<p class="rnote">Data: public in-game data collected by EagleEye (kingdom totals as of ${REPORT_DATE}; Mystic Trial records from around Nov 3–16). EagleEye is an unofficial Kingshot service.</p>`;

function body1() {
  const rows = MYSTIC_STATS.map(s => `<tr><th>${esc(trial(s))}</th><td>${esc(st(s.p50))}</td><td>${esc(st(s.p90))}</td><td>${esc(st(s.p99))}</td><td><b>${esc(st(s.max))}</b></td><td>${nf(s.n)}</td></tr>`).join("");
  const rs = MYSTIC_STATS.find(s => s.key === "radiant_spire");
  return `<p>Mystic Trial is PvE where you progress through six kinds of stages: Coliseum, Forest of Life, Crystal Cave, Knowledge Nexus, Molten Fort and Radiant Spire. EagleEye collects the records of each kingdom's top 10 players. This article looks at how far <b>each kingdom's best record</b> has got, trial by trial. Records are written as "chapter-stage" (a chapter has 10 stages).</p>
<h2>Distribution by trial (each kingdom's best record)</h2>
<div class="rtable"><table><thead><tr><th>Trial</th><th>Median kingdom</th><th>Top 10%</th><th>Top 1%</th><th>Furthest</th><th>Kingdoms</th></tr></thead><tbody>${rows}</tbody></table></div>
<p>"Median kingdom" is the best record of the kingdom exactly in the middle when sorted by record. For Radiant Spire, for example, half of all kingdoms have a best record beyond ${esc(st(rs.p50))}, and the top 10% of kingdoms are past ${esc(st(rs.p90))}. The furthest is ${esc(st(rs.max))}.</p>
<h2>Each trial progresses differently</h2>
<p>In Coliseum and Radiant Spire, even the median kingdom is past chapter 60. Forest of Life and Knowledge Nexus are in the 20s and 30s. Because some trials are easier to progress than others, <b>numbers can't be compared across trials</b>. When comparing kingdoms, compare the same trial.</p>
<h2>Differences by kingdom age (average best record)</h2>
${MYSTIC_STATS.map(s => bar(trial(s) + " (≤180 days)", s.le180, s.max, st(s.le180)) + bar(trial(s) + " (181–365 days)", s.d181, s.max, st(s.d181)) + bar(trial(s) + " (366+ days)", s.gt365, s.max, st(s.gt365))).join("")}
<p>In every trial, older kingdoms have further best records. Between kingdoms up to 180 days old and those 366+ days old, the Radiant Spire average differs from ${esc(st(rs.le180))} to ${esc(st(rs.gt365))}. <b>When looking at your kingdom's record, compare it with kingdoms of a similar age.</b> Kingdom pages show the rank among all kingdoms for each trial.</p>
<p class="rlinks">Your kingdom's records: pick your kingdom from <a href="/kingdoms">Kingdoms</a> and see the "Mystic Trial (a guide to strength)" section.</p>`;
}

function body2() {
  const ex = COHORT_EXAMPLES.map(e => `<tr><td>${kLink(e.kid)}</td><td>${e.age} days</td><td>${(e.power / 1e9).toFixed(1)}B<small> (#${e.powerRank})</small></td><td>${esc(st(e.v))}<small> (#${e.mysticRank})</small></td></tr>`).join("");
  const rhos = MYSTIC_STATS.map(s => bar(trial(s), s.rho, 1, s.rho.toFixed(2))).join("");
  return `<p>Kingshot's total power is the sum of points from troops (count and tier), buildings, research, gear, heroes and more. It also grows a lot from troop counts and building upgrades, so <b>total power isn't directly proportional to strength</b>. How closely, then, does a kingdom's total power relate to its Mystic Trial records, which are said to show differences in how far players have built up? We checked with EagleEye's data.</p>
<h2>Across all kingdoms: there is a relationship</h2>
<p>For every kingdom, we calculated how the rank by total power relates to the rank by best Mystic Trial record (the rank correlation coefficient; the closer to 1, the more the ranks line up).</p>
${rhos}
<p>Every trial is between 0.66 and 0.74, so <b>kingdoms with more total power clearly tend to be further in Mystic Trial</b>. But time plays a big part here: kingdoms that have been open longer have both more power and further records.</p>
<h2>Same kingdom age: a relationship, with many exceptions</h2>
<p>We compared Radiant Spire again using only kingdoms ${COHORT.from}–${COHORT.to} days old (${COHORT.n} kingdoms). The correlation is ${COHORT.rho.toFixed(2)}, so there is still a relationship. On the other hand, of the ${COHORT.mysticTop10} kingdoms whose best Radiant Spire record is in the top 10%, <b>${COHORT.mysticTop10PowerBelowMedian} are in the bottom half by total power</b>. Among kingdoms of the same age, some don't stand out in power yet have top-ranked best records.</p>
<div class="rtable"><table><thead><tr><th>Kingdom</th><th>Age</th><th>Total power (of ${COHORT.n})</th><th>Best Radiant Spire (of ${COHORT.n})</th></tr></thead><tbody>${ex}</tbody></table></div>
<p>The top three kingdoms rank in the 400s by power, yet their best Radiant Spire record is around #50. The bottom three are high in power, yet their record ranks around #300.</p>
<h2>Reading these numbers</h2>
<ul><li>A kingdom's total power is the <b>total for the whole kingdom</b>, while the best Mystic Trial record is <b>one top player's</b> record. They measure things of a different size.</li>
<li>KvK and Swordland Showdown are said to depend largely on the strength of the top players who lead rallies. That's why EagleEye weighs the best Mystic Trial record more than total power when comparing kingdoms.</li>
<li>Both numbers are guides. They don't predict results.</li></ul>`;
}

function body3() {
  const k = KVK_S23;
  return `<p>For all ${nf(k.pairs)} matchups in KvK Season ${k.season}, we compared both kingdoms' best records in the six Mystic Trials (the same method as EagleEye's <a href="/kvk/s${k.season}">KvK matchups</a>). We also looked at how this relates to which kingdom has more total power.</p>
<h2>Breakdown of matchups</h2>
${bar("One side ahead in all 6 (6-0)", k.sweep, k.pairs, nf(k.sweep) + " pairs")}${bar("Even at 3-3", k.even, k.pairs, nf(k.even) + " pairs")}${bar("Within 1 trial (incl. 3-3)", k.close, k.pairs, nf(k.close) + " pairs")}
<p>Of all ${nf(k.pairs)} matchups, ${nf(k.sweep)} (${pct(k.sweep, k.pairs)}) had one kingdom ahead in all six trials. ${nf(k.even)} (${pct(k.even, k.pairs)}) were even at 3-3.</p>
<h2>Is the kingdom with more power also ahead in Mystic Trial?</h2>
<p>In the ${nf(k.decided)} matchups that weren't 3-3, we counted whether the kingdom with more total power was also ahead in Mystic Trial.</p>
${bar("More power, also ahead in Mystic Trial", k.powerLeaderAlsoMystic, k.decided, `${nf(k.powerLeaderAlsoMystic)} pairs (${pct(k.powerLeaderAlsoMystic, k.decided)})`)}${bar("Less power, ahead in Mystic Trial", k.powerLeaderBehind, k.decided, `${nf(k.powerLeaderBehind)} pairs (${pct(k.powerLeaderBehind, k.decided)})`)}
<p><b>The kingdom with more power was also ahead in Mystic Trial in less than half of matchups</b> (${pct(k.powerLeaderAlsoMystic, k.decided)}). In ${nf(k.powerLeaderBehind20)} matchups, the kingdom with less power was ahead in Mystic Trial despite a power gap of 20% or more.</p>
<p>The two kingdoms in a matchup differ in power by ${k.avgPowerRatio}× on average, much closer than kingdoms in general. Across all kingdoms (<a href="/reports/power-vs-mystic-2026-11">total power vs Mystic Trial</a>) power and records were related, but <b>between kingdoms with similar power, which has more power tells you almost nothing about the gap in top players' records</b>.</p>
<h2>Reading these numbers</h2>
<ul><li>Total power is as of ${REPORT_DATE}; Mystic Trial records are from around Nov 3–7. These are not numbers from during KvK.</li>
<li>KvK is decided by prep phase points and the fight for the castle in the battle phase, not by Mystic Trial records. This article doesn't predict results; it offers a guide for comparison.</li></ul>
<p class="rlinks"><a href="/kvk/s${k.season}">See all KvK Season ${k.season} matchups</a></p>`;
}

function body4() {
  const maxPct = Math.max(...GROWTH_BUCKETS.map(b => b.gainPct));
  const rows = GROWTH_BUCKETS.map(b => `<tr><th>${esc(ageLabel(b.label))}</th><td>${nf(b.n)}</td><td>${b.power.toFixed(1)}B</td><td>${b.gain.toFixed(2)}B</td><td><b>${b.gainPct.toFixed(1)}%</b></td><td>${b.max.toFixed(1)}B</td></tr>`).join("");
  return `<p>How fast does a new kingdom's total power grow after it opens? We split all 2,621 kingdoms by age and compared their 7-day power growth.</p>
<h2>7-day power growth by kingdom age (average)</h2>
${GROWTH_BUCKETS.map(b => bar(ageLabel(b.label), b.gainPct, maxPct, b.gainPct.toFixed(1) + "%")).join("")}
<div class="rtable"><table><thead><tr><th>Kingdom age</th><th>Kingdoms</th><th>Total power (avg)</th><th>7-day growth (avg)</th><th>Growth rate</th><th>Largest growth</th></tr></thead><tbody>${rows}</tbody></table></div>
<h2>What we found</h2>
<ul><li><b>Kingdoms up to 30 days old grow their total power by 46% a week on average.</b> Their total power is still small at this stage (14.6B on average), so similar amounts of growth make a large percentage.</li>
<li>It's 9% at 31–60 days, and from day 61 it <b>levels off at around 5–6%</b>.</li>
<li>The amount gained (B) is larger in older kingdoms (about 5.0B on average at 366+ days). Their total power is bigger, so a similar rate means a larger amount.</li>
<li>Among kingdoms up to 180 days old, growth was highest at 0–30 days (3.39B on average) and 91–120 days (3.35B on average).</li></ul>
<h2>Reading these numbers</h2>
<ul><li>"7-day power growth" is MightPulse's value. None of the 2,621 kingdoms had a negative value, so it is <b>the total gained, with losses not subtracted</b> (total power itself goes down, for example when troops are lost).</li>
<li>Total power isn't directly proportional to strength. A kingdom that grows fast isn't necessarily strong (<a href="/reports/power-vs-mystic-2026-11">total power vs Mystic Trial</a>).</li></ul>
<p class="rlinks">See kingdoms growing this week in the kingdom ranking on <a href="/kingdoms">Kingdoms</a>.</p>`;
}


const SOURCE_NOTE_2026_12 = `<p class="rnote">Data: EagleEye's totals for all 2,650 kingdoms (as of ${REPORT_DATE_2026_12}). EagleEye is an unofficial Kingshot service.</p>`;
const ageLabel2 = label => ({ "〜90日": "Up to 90 days", "91〜180日": "91–180 days", "181〜365日": "181–365 days", "366〜500日": "366–500 days", "501日〜": "501+ days" }[label] || label);

function body5() {
  const T = GROWTH_PARTS_TOTAL_2026_12;
  const rows = GROWTH_PARTS_2026_12.map(b => `<tr><th>${esc(ageLabel2(b.label))}</th><td>${nf(b.n)}</td><td>${pct(b.soldier, b.n)}</td><td>${pct(b.research, b.n)}</td><td>${pct(b.pet, b.n)}</td><td>${pct(b.building, b.n)}</td><td>${pct(b.other, b.n)}</td></tr>`).join("");
  const rows2 = GROWTH_PARTS_2026_12.map(b => `<tr><th>${esc(ageLabel2(b.label))}</th><td>+${b.powerMed.toFixed(1)}%</td><td>${nf(b.powerDown)} kingdoms (${pct(b.powerDown, b.n)})</td></tr>`).join("");
  return `<p>The "last 30 days" section of each kingdom page shows which part of total power (troop, research, building, pet, hero, governor gear or governor gem power) <b>grew the most compared with 30 days earlier</b>. Counting this for every kingdom by age shows that what grows changes clearly with a kingdom's stage.</p>
<h2>The part that grew the most, by kingdom age</h2>
${GROWTH_PARTS_2026_12.map(b => bar(ageLabel2(b.label) + ": troops", b.soldier, b.n, pct(b.soldier, b.n)) + bar(ageLabel2(b.label) + ": research", b.research, b.n, pct(b.research, b.n))).join("")}
<div class="rtable"><table><thead><tr><th>Kingdom age</th><th>Kingdoms</th><th>Troops</th><th>Research</th><th>Pets</th><th>Buildings</th><th>Other</th></tr></thead><tbody>${rows}</tbody></table></div>
<p>Each share is the share of kingdoms of that age whose fastest-growing part was that item. "Other" is hero, governor gear and governor gem power.</p>
<h2>What we found</h2>
<ul><li><b>Among kingdoms up to 180 days old, troop power grew the most in ${pct(T.youngSoldier, T.young)}</b> (${nf(T.youngSoldier)} of ${nf(T.young)}). Research power was never the fastest-growing part.</li>
<li><b>After day 181, research power is the fastest-growing part in most kingdoms</b> (${nf(T.olderResearch)} of ${nf(T.older)}, ${pct(T.olderResearch, T.older)}), and ${pct(559, 794)} at 181–365 days.</li>
<li>In kingdoms older than 500 days, building power grew the most in ${pct(95, 660)}, more than at other ages.</li>
<li>Pet power accounts for a steady share (12–20%) up to day 500, but drops to ${pct(14, 660)} after day 501.</li></ul>
<p>This is a guide to what kingdoms at each stage are putting effort into. It describes kingdom-wide totals, not a recommendation for individual players.</p>
<h2>How much did total power grow in 30 days?</h2>
<div class="rtable"><table><thead><tr><th>Kingdom age</th><th>30-day power growth (median)</th><th>Kingdoms whose power fell</th></tr></thead><tbody>${rows2}</tbody></table></div>
<p>Overall, the median kingdom's total power grew +${T.powerMed}% in 30 days. On the other hand, <b>${nf(T.powerDown)} of ${nf(T.powerN)} kingdoms (${pct(T.powerDown, T.powerN)}) had less total power than 30 days earlier</b>. These were concentrated in kingdoms older than 180 days; none were 90 days old or younger. The older the kingdom, the larger the share whose power fell over 30 days.</p>
<h2>Reading these numbers</h2>
<ul><li>"Grew the most" is chosen by <b>growth rate (%)</b> versus 30 days earlier. A part that starts small can show a large rate from a small gain, so it isn't necessarily the part that gained the most (B).</li>
<li>What grows depends on when new features unlock (<a href="/kingdom-timeline">kingdom timeline</a>). Ages are estimates and vary by kingdom.</li>
<li>Total power and its parts measure size and aren't directly proportional to strength (<a href="/reports/power-vs-mystic-2026-11">total power vs Mystic Trial</a>).</li>
<li>Kingdoms without 30 days of records (such as newly opened ones) aren't counted.</li></ul>
<p class="rlinks">See your kingdom's last 30 days by choosing it from <a href="/kingdoms">Kingdoms</a>.</p>`;
}

function body6() {
  const T = ALLIANCE_CONCENTRATION_TOTAL_2026_12;
  const C = ALLIANCE_CONCENTRATION_2026_12;
  const maxShare = Math.max(...C.map(b => b.shareMed));
  const rows = C.map(b => `<tr><th>${esc(ageLabel2(b.label))}</th><td>${nf(b.n)}</td><td><b>${b.shareMed.toFixed(1)}%</b></td><td>${b.shareP90.toFixed(1)}%</td><td>${nf(b.half)} (${pct(b.half, b.n)})</td><td>${b.ratioMed.toFixed(2)}×</td><td>${pct(b.top10Six, b.n)}</td></tr>`).join("");
  return `<p>Is a kingdom's strength gathered in one alliance, or spread across several? Using each kingdom's <b>top 5 alliances by alliance power</b> and <b>top 10 players by personal power</b>, we compared every kingdom.</p>
<h2>The #1 alliance's share of the top 5</h2>
<p>Taking the combined alliance power of the top 5 alliances as 100%, we compared the #1 alliance's share by kingdom age (median kingdom). If all five were the same size, it would be 20%.</p>
${C.map(b => bar(ageLabel2(b.label), b.shareMed, maxShare, b.shareMed.toFixed(1) + "%")).join("")}
<div class="rtable"><table><thead><tr><th>Kingdom age</th><th>Kingdoms</th><th>#1 share (median)</th><th>#1 share (top 10%)</th><th>#1 has half or more</th><th>#1 ÷ #2 (median)</th><th>6+ of top 10 in #1</th></tr></thead><tbody>${rows}</tbody></table></div>
<h2>What we found</h2>
<ul><li><b>The older the kingdom, the more power is gathered in its #1 alliance.</b> The median #1 share was ${C[0].shareMed}% for kingdoms up to 90 days old and ${C[4].shareMed}% after day 501.</li>
<li><b>No kingdom up to 180 days old had a #1 alliance with half or more of the top 5</b>, but ${pct(112, 694)} did at 366–500 days and ${pct(152, 660)} after day 501. Overall it was ${nf(T.half)} of ${nf(T.n)} kingdoms.</li>
<li>The gap between the #1 and #2 alliances also widens with age (from 1.13× to 1.32× in the median kingdom).</li>
<li>Kingdoms where 6 or more of the top 10 players are in the #1 alliance: ${pct(40, 133)} up to 90 days old, ${pct(335, 660)} after day 501.</li></ul>
<h2>Reading these numbers</h2>
<ul><li>The share is <b>within the top 5 alliances combined</b>, not a share of the kingdom's total power.</li>
<li>Alliance power and personal power measure size and aren't directly proportional to strength. A large #1 share doesn't mean the kingdom is strong.</li>
<li>Top 5 alliances and top 10 players are compared at the same point in time, as shown on the kingdom page (most kingdoms are refreshed monthly). Players without an alliance tag aren't counted toward the #1 alliance.</li>
<li>Kingdoms with unknown age (such as newly opened ones) aren't included in the by-age table.</li></ul>
<p class="rlinks">See each kingdom's top 5 alliances by choosing it from <a href="/kingdoms">Kingdoms</a>. To compare alliances in detail, use <a href="/alliance/compare">Alliance compare</a> (free sign-up).</p>`;
}


const SOURCE_NOTE_2026_12B = `<p class="rnote">Data: EagleEye's KvK Season 24 matchups and totals for all kingdoms (as of ${REPORT_DATE_2026_12}; Mystic Trial records from around Nov 29, 2026). EagleEye is an unofficial Kingshot service.</p>`;
const TRIAL_JA_EN = { "闘技場": "Coliseum", "生命の森": "Forest of Life", "水晶鉱山": "Crystal Cave", "知識の枢軸": "Knowledge Nexus", "溶岩要塞": "Molten Fort", "輝光の塔": "Radiant Spire" };
const GROWTH_EN = { "闘技場": "heroes and hero gear", "生命の森": "pets", "水晶鉱山": "governor charms", "知識の枢軸": "research", "溶岩要塞": "governor gear", "輝光の塔": "everything" };
const stageEn = j => TRIAL_JA_EN[j] || j;

function body7() {
  const k = KVK_S24, o = KVK_S23;
  const dec24 = k.powerLeaderAlsoMystic + k.powerLeaderBehind;
  const rows = [
    ["One side ahead in all six (6-0)", pct(o.sweep, o.pairs), pct(k.sweep, k.compared)],
    ["Even at 3-3", pct(o.even, o.pairs), pct(k.even, k.compared)],
    ["More power, also ahead in Mystic Trial", pct(o.powerLeaderAlsoMystic, o.decided), pct(k.powerLeaderAlsoMystic, dec24)],
    ["20%+ power gap, smaller side ahead", pct(o.powerLeaderBehind20, o.decided), pct(k.powerLeaderBehind20, dec24)],
    ["Power gap between the two (average)", o.avgPowerRatio + "×", k.avgPowerRatio + "×"]
  ].map(([a, b, c]) => `<tr><th>${esc(a)}</th><td>${esc(b)}</td><td><b>${esc(c)}</b></td></tr>`).join("");
  return `<p>We compared all ${nf(k.pairs)} matchups in KvK Season ${k.season} by each kingdom's best record in the six Mystic Trials (the same comparison as EagleEye's <a href="/kvk/s${k.season}">KvK matchups</a>), side by side with the previous season (<a href="/reports/kvk-s23-matchups">Season 23 analysis</a>).</p>
<p>We compared the <b>${nf(k.compared)} matchups</b> where both kingdoms have records. The other ${nf(k.noData)} pair two kingdoms under 280 days old.</p>
<h2>How the matchups split</h2>
${bar("One side ahead in all six (6-0)", k.sweep, k.compared, `${nf(k.sweep)} (${pct(k.sweep, k.compared)})`)}${bar("Even at 3-3", k.even, k.compared, `${nf(k.even)} (${pct(k.even, k.compared)})`)}
<p><b>About one matchup in four</b> had one side ahead in all six trials, and about one in ten was even at 3-3 — almost the same as Season 23.</p>
<h2>Is the kingdom with more power also ahead in Mystic Trial?</h2>
${bar("More power, also ahead", k.powerLeaderAlsoMystic, dec24, `${nf(k.powerLeaderAlsoMystic)} (${pct(k.powerLeaderAlsoMystic, dec24)})`)}${bar("Less power, ahead", k.powerLeaderBehind, dec24, `${nf(k.powerLeaderBehind)} (${pct(k.powerLeaderBehind, dec24)})`)}
<p>Of the ${nf(dec24)} matchups that weren't even and didn't have equal power, <b>the kingdom with more power was also ahead in Mystic Trial in only ${pct(k.powerLeaderAlsoMystic, dec24)}</b> — under half again, as in Season 23 (${pct(o.powerLeaderAlsoMystic, o.decided)}). Between kingdoms of similar power, which has more power tells you nothing about the gap in top players' records.</p>
<h2>Compared with Season 23</h2>
<div class="rtable"><table><thead><tr><th></th><th>Season 23</th><th>Season 24</th></tr></thead><tbody>${rows}</tbody></table></div>
<ul><li><b>The power gap between paired kingdoms shrank from ${o.avgPowerRatio}× to ${k.avgPowerRatio}× on average</b>: kingdoms of more similar power are being matched. The median gap in kingdom age is ${k.ageGapMed} days.</li>
<li><b>${k.repeat}</b> kingdoms were paired with the same opponent as in Season 23.</li>
<li>Of the kingdoms compared in both seasons, ${pct(k.sameSide, k.sameSideBoth)} were on the same side (ahead both times or behind both times). For four in ten, a new opponent flipped the result.</li></ul>
<h2>Reading these numbers</h2>
<ul><li>Mystic Trial records are from around Nov 29; total power is as of ${REPORT_DATE_2026_12}. These are not numbers from during KvK.</li>
<li>KvK is decided by prep-phase points and the fight for the castle. This article doesn't predict results.</li></ul>
<p class="rlinks"><a href="/kvk/s${k.season}">See all KvK Season ${k.season} matchups</a></p>`;
}

function body8() {
  const rows = MYSTIC_TOP_GAP.map(m => `<tr><th>${esc(stageEn(m.label))}</th><td>${esc(m.medBest)}</td><td>${esc(m.medAvg)}</td><td>${(m.gapMed / 10).toFixed(1)} chapters</td><td>${m.ratio.toFixed(1)}%</td><td>${m.lone} / ${m.top10}</td></tr>`).join("");
  const maxGap = Math.max(...MYSTIC_TOP_GAP.map(m => m.gapMed));
  const rho = MYSTIC_TOP_GAP.map(m => m.rho);
  return `<p>For each trial, the kingdom page shows the kingdom's <b>best record</b> and the <b>top 10 average</b>. How many kingdoms have only one standout player? We compared all ${nf(MYSTIC_TOP_GAP[0].n)} kingdoms with records.</p>
<h2>Gap between the best record and the top 10 average (median kingdom)</h2>
${MYSTIC_TOP_GAP.map(m => bar(stageEn(m.label), m.gapMed, maxGap, (m.gapMed / 10).toFixed(1) + " ch.")).join("")}
<div class="rtable"><table><thead><tr><th>Trial</th><th>Best record</th><th>Top 10 average</th><th>Gap</th><th>Average ÷ best</th><th>Only #1 strong</th></tr></thead><tbody>${rows}</tbody></table></div>
<p>"Only #1 strong" counts kingdoms whose best record is in the top 10% of all kingdoms while their top 10 average is below the median (out of the kingdoms whose best record is in the top 10%).</p>
<h2>What we found</h2>
<ul><li><b>The top 10 average is 83–88% of the best record.</b> The gap is about 10 chapters in Coliseum and Radiant Spire, and 4–6 chapters in the other four.</li>
<li><b>Kingdoms where only the #1 is strong barely exist.</b> Of the roughly 180 kingdoms per trial whose best record is in the top 10%, only 1–3 had a top 10 average below the median.</li>
<li>The rank correlation between the best record and the top 10 average is ${Math.min(...rho).toFixed(2)}–${Math.max(...rho).toFixed(2)}: <b>a kingdom with a high best record has a strong top 10 overall.</b></li></ul>
<p>EagleEye's KvK matchup comparison uses each kingdom's best record. This shows the best record works as a guide to a kingdom's whole top tier, not just one player.</p>
<h2>Reading these numbers</h2>
<ul><li>Records are "chapter-stage" (10 stages per chapter). Trials progress at different speeds, so don't compare across trials.</li>
<li>Mystic Trial records are a guide to account builds, not to a kingdom's overall strength.</li></ul>
<p class="rlinks">See your kingdom's best record and top 10 average by choosing it from <a href="/kingdoms">Kingdoms</a>.</p>`;
}

function body9() {
  const sp = MYSTIC_SPREAD;
  const rows = MYSTIC_PAIRS.map(([a, b, r]) => `<tr><th>${esc(stageEn(a))} × ${esc(stageEn(b))}</th><td><b>${r.toFixed(2)}</b></td><td>${esc(GROWTH_EN[a])} / ${esc(GROWTH_EN[b])}</td></tr>`).join("");
  const bestRows = Object.entries(sp.best).map(([k, v]) => bar(stageEn(k), v, sp.n, `${nf(v)} (${pct(v, sp.n)})`)).join("");
  return `<p>Each of the six Mystic Trials tests a different part of an account (<a href="/guides/mystic-trial">Mystic Trial basics</a>, Japanese): Coliseum heroes, Forest of Life pets, Crystal Cave governor charms, Knowledge Nexus research, Molten Fort governor gear, and Radiant Spire everything. How closely do a kingdom's best records line up across trials? We checked the ${nf(sp.n)} kingdoms with records in all six.</p>
<h2>Rank correlation between trials (best record)</h2>
<div class="rtable"><table><thead><tr><th>Pair</th><th>Correlation</th><th>What each tests</th></tr></thead><tbody>${rows}</tbody></table></div>
<p>The closer to 1, the more a kingdom ranked high in one trial also ranks high in the other.</p>
<h2>What we found</h2>
<ul><li><b>Coliseum and Radiant Spire correlate at 0.98</b>, the strongest pair. Heroes count in both.</li>
<li><b>Crystal Cave (charms) and Molten Fort (governor gear) correlate at 0.96</b>: governor charms and gear grow together.</li>
<li><b>Knowledge Nexus (research) is the most independent trial</b> (0.71 with Molten Fort, 0.73 with Crystal Cave). Research progress differs by kingdom separately from gear and charms.</li>
<li>Every pair is above 0.7: a kingdom strong in one trial is broadly strong in the others.</li></ul>
<h2>Each kingdom's strongest trial</h2>
<p>For each kingdom, we counted the trial where it ranks best among all kingdoms.</p>
${bestRows}
<p>Knowledge Nexus, Molten Fort and Forest of Life are each the strongest trial for just over a fifth of kingdoms; Radiant Spire is the strongest for only ${pct(sp.best["輝光の塔"], sp.n)}. Since everything counts in Radiant Spire, its rank sits close to the average of the others.</p>
<p>The gap between a kingdom's best and worst trial ranks is ${sp.spreadMed} percentage points for the median kingdom. ${nf(sp.wide)} kingdoms (${pct(sp.wide, sp.n)}) have a gap of 50 points or more — clear strengths and weaknesses.</p>
<h2>Reading these numbers</h2>
<ul><li>These compare each kingdom's best records; the top player can differ between trials.</li>
<li>Correlations are Spearman rank correlations.</li></ul>
<p class="rlinks">See your kingdom's rank in each trial by choosing it from <a href="/kingdoms">Kingdoms</a>.</p>`;
}

// 日本語版と同じ slug・同じ順番
export const REPORTS_EN = Object.freeze({
  "mystic-trial-distribution-2026-11": { title: "Mystic Trial across all 2,621 kingdoms: how far have the best records got?", lead: "For each of the six trials, the distribution of each kingdom's best record and how it differs by kingdom age.", findings: ["The median kingdom's best record is 70-1 in Radiant Spire and 66-8 in Coliseum. Forest of Life (26-9) and Knowledge Nexus (29-2) progress more slowly.", "The average best Radiant Spire record is 34-8 for kingdoms up to 180 days old and 84-6 for kingdoms 366+ days old. Compare kingdoms of a similar age."], body: body1 },
  "power-vs-mystic-2026-11": { title: "Is total power proportional to Mystic Trial? A comparison of kingdoms of the same age", lead: "How a kingdom's total power relates to its best Mystic Trial record, across all kingdoms and among kingdoms of the same age.", findings: ["Rank correlation is 0.66–0.74 across all kingdoms, and 0.69 among kingdoms 500–600 days old. Related, but not proportional.", "Of the 52 kingdoms with a top-10% best Radiant Spire record, 7 are in the bottom half by power. Some rank in the 400s by power yet around #50 by record."], body: body2 },
  "kvk-s23-matchups": { title: "KvK Season 23 matchup analysis: is the kingdom with more power also ahead in Mystic Trial?", lead: "We compared the six Mystic Trials in all 1,219 matchups and counted how this relates to total power.", findings: ["The kingdom with more power was also ahead in Mystic Trial in 44.8% of matchups (481 of 1,073). Less than half.", "319 matchups (26.2%) had one side ahead in all six trials; 146 (12%) were even at 3-3."], body: body3 },
  "young-kingdom-growth-2026-11": { title: "How fast do new kingdoms grow? Power growth by kingdom age", lead: "We split all 2,621 kingdoms by age and compared their 7-day power growth.", findings: ["Kingdoms up to 30 days old grow their power by 46% a week on average. It's 9% at 31–60 days and settles at around 5–6% from day 61.", "Older kingdoms gain larger amounts (about 5.0B on average at 366+ days)."], body: body4 },
  "power-growth-breakdown-2026-12": { date: REPORT_DATE_2026_12, note: SOURCE_NOTE_2026_12, title: "Which part of total power grew in the last 30 days? Differences by kingdom age", lead: "We counted each kingdom's fastest-growing part of total power over the last 30 days by kingdom age, to see how what grows changes with a kingdom's stage.", findings: ["Among kingdoms up to 180 days old, troop power grew the most in 81.3%. Research power was never the fastest-growing part.", "After day 181, research power is the fastest-growing part in most kingdoms (63.6%).", "12.3% of kingdoms had less total power than 30 days earlier, concentrated in kingdoms older than 180 days."], body: body5 },
  "alliance-concentration-2026-12": { date: REPORT_DATE_2026_12, note: SOURCE_NOTE_2026_12, title: "Is a kingdom's power gathered in its #1 alliance? A look at the top 5 alliances and top 10 players", lead: "From each kingdom's top 5 alliances and its top 10 players' alliances, we compared how much power is gathered in the #1 alliance by kingdom age.", findings: ["The #1 alliance's share of the top 5 (median kingdom) is 25.4% up to 90 days and 39.3% after day 501. The older the kingdom, the more concentrated.", "A #1 alliance with half or more of the top 5: none up to 180 days old, 23.0% after day 501."], body: body6 },
  "kvk-s24-matchups": { date: REPORT_DATE_2026_12, note: SOURCE_NOTE_2026_12B, title: "KvK Season 24 matchup analysis: what changed from Season 23?", lead: "We compared all 1,250 matchups across the six Mystic Trials, looked at how this relates to total power, and at what changed from the previous season.", findings: ["The kingdom with more power was also ahead in Mystic Trial in 43.6% of matchups — under half again, after 44.8% in Season 23.", "The average power gap between paired kingdoms shrank from 1.38× to 1.22×. No kingdom got the same opponent as in Season 23."], body: body7 },
  "mystic-top-vs-top10-2026-12": { date: REPORT_DATE_2026_12, note: SOURCE_NOTE_2026_12B, title: "Is only the #1 strong? Mystic Trial best records vs the top 10 average", lead: "Across all 1,852 kingdoms, we measured the gap between each kingdom's best record and its top 10 average in each trial.", findings: ["The top 10 average is 83–88% of the best record: about 10 chapters behind in Coliseum and Radiant Spire, 4–6 in the others.", "Kingdoms where only the #1 is strong barely exist (1–3 of the ~180 kingdoms per trial with a top-10% best record)."], body: body8 },
  "mystic-stage-correlation-2026-12": { date: REPORT_DATE_2026_12, note: SOURCE_NOTE_2026_12B, title: "Do the six Mystic Trials grow together? How trials relate, and each kingdom's strengths", lead: "Across 1,776 kingdoms with records in all six trials, we measured how trial ranks relate and which trial each kingdom is strongest in.", findings: ["Coliseum and Radiant Spire (both hero-driven) correlate at 0.98; Crystal Cave and Molten Fort (charms and gear) at 0.96.", "Knowledge Nexus (research) is the most independent trial. 6% of kingdoms have clear strengths and weaknesses."], body: body9 }
});

export function renderReportsIndexEn({ origin = "" } = {}) {
  const list = REPORTS.map(r => { const e = REPORTS_EN[r.slug]; return `<a class="rcard" href="/reports/${r.slug}"><b>${esc(e.title)}</b><small>${esc(e.lead)}</small><ul class="rfind">${e.findings.map(f => `<li>${esc(f)}</li>`).join("")}</ul><em>Read the report →</em></a>`; }).join("");
  const body = `${REPORTS_CSS}<nav class="crumbs"><a href="/">EagleEye</a> › Data reports</nav>
<h1>Data reports</h1><p class="lead">How events work is covered in <a href="/guides">Event basics</a>. Here we write up what the data EagleEye collects from every Kingshot kingdom shows. These aren't strategy guides; they're articles about numbers and how to read them. The main findings of each report are listed below.</p>
<div class="rlist">${list}</div>${SOURCE_NOTE}`;
  const jsonLd = origin ? { "@context": "https://schema.org", "@type": "CollectionPage", name: "Kingshot data reports", url: origin + "/en/reports", inLanguage: "en",
    mainEntity: { "@type": "ItemList", itemListElement: REPORTS.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: origin + "/en/reports/" + x.slug, name: REPORTS_EN[x.slug].title })) } } : null;
  return shell({ title: "Kingshot Data Reports | EagleEye", description: "What the data from every Kingshot kingdom shows: Mystic Trial record distribution, its relationship with total power, KvK matchup analysis, and how new kingdoms grow.", canonical: origin + "/en/reports", body, jsonLd, origin, lang: "en" });
}

export function renderReportEn(slug, { origin = "" } = {}) {
  const e = REPORTS_EN[slug];
  if (!e) return null;
  const others = REPORTS.filter(x => x.slug !== slug).map(x => `<li><a href="/reports/${x.slug}">${esc(REPORTS_EN[x.slug].title)}</a></li>`).join("");
  const body = `${REPORTS_CSS}<nav class="crumbs"><a href="/">EagleEye</a> › <a href="/reports">Data reports</a></nav>
<article><h1>${esc(e.title)}</h1><p class="rmeta">Published ${e.date || REPORT_DATE} · EagleEye</p><p class="lead">${esc(e.lead)}</p>
${e.body()}
${e.note || SOURCE_NOTE}</article>
<h2>Other reports</h2><ul>${others}</ul>`;
  const jsonLd = { "@context": "https://schema.org", "@type": "Article", headline: e.title, datePublished: e.date || REPORT_DATE, dateModified: e.date || REPORT_DATE, author: { "@type": "Organization", name: "EagleEye" }, publisher: { "@type": "Organization", name: "EagleEye" }, mainEntityOfPage: origin + "/en/reports/" + slug, inLanguage: "en" };
  return shell({ title: `${e.title} | Kingshot data reports | EagleEye`, description: e.lead, canonical: origin + "/en/reports/" + slug, body, jsonLd, origin, lang: "en" });
}
