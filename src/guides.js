// 読み物：イベントの基本（/guides）。2026-11-19
// ・複数の攻略サイト・公式ヘルプの説明を読み比べ、一致している事実だけを EagleEye の言葉でまとめたもの（文章の転載・直訳はしない）。
// ・一致している事実は言い切る（「〜とする解説があります」と人のせいにしない・主人の指摘 2026-12-02）。
// ・記事には出典やしらべ方の細かい説明を書かず「EagleEye 調べ」とする（主人の判断 2026-12-02）。照合は今まで通り2つ以上の出典で行う。
// ・「意見が分かれる」「ゲーム内で確かめてください」も言い換えただけで同じ（主人の指摘 2026-12-02）。割れている点は EagleEye として答えを決めるか、書かない。

// ・総力は強さと比例しない（docs/KINGSHOT_GAME_KNOWLEDGE.md）。勝敗の予想はしない。
// ・EagleEye のデータで分かることは、データの日付つきで書く（独自の内容）。
import { shell } from "./public-pages.js";
import { GUIDE_PATHS, GUIDE_SLUGS, GUIDE_SLUGS_EN } from "./guides-paths.js";
import { GUIDES_EN } from "./guides-en.js";

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const GUIDE_DATE = "2026-11-19";
const noteFor = date => `<p class="gnote">EagleEye 調べ（${date} 時点）。イベントの決まりはアップデートで変わることがあります。EagleEye はキングショットの非公式サービスです。</p>`;

const GUIDES = [
  {
    slug: "swordland-showdown",
    title: "聖剣争奪とは？ 流れ・ポイントの稼ぎ方・準備しておくこと",
    lead: "同盟どうしが1時間で戦う「聖剣争奪」の流れと、勝ち負けの決まり方、始まる前に準備しておくことをまとめました。",
    points: ["同盟と同盟が1時間で戦い、終わった時点のポイントが多い方が勝ち", "建物を取って持ち続けるのが中心。撃破や輸送隊・地下の施設でもポイントが入る", "始まる時に部隊が城に戻って空いていないと参加できない"],
    body: () => `
<h2>どんなイベント？</h2>
<p>聖剣争奪（Swordland Showdown）は、<b>同盟と同盟が専用の戦場で1時間戦う</b>イベントです。戦いは日曜です。</p>
<p>参加できるのは、<b>同盟総力が上位の同盟</b>です。同盟は「レギオン」という部隊の単位で登録し、1つの同盟から2つまで出せます。1つのレギオンの出場は30人で、ほかに控えも登録できます。</p>

<h2>始まるまでの流れ</h2>
<ol>
<li><b>参加の登録</b>：同盟のリーダーや R4 が、出場するメンバーをレギオンに登録します。メンバーは1つのレギオンにだけ入れます。</li>
<li><b>組み合わせ</b>：登録が終わると対戦相手が決まります。決め方は公開されていません。</li>
<li><b>戦い（1時間）</b>：選んだ時間帯に始まります。</li>
</ol>

<h2>勝ち負けの決まり方</h2>
<p>1時間が終わった時点で、<b>ポイント（レリックポイント）が多い同盟の勝ち</b>です。ポイントの主な入り方は次のとおりです。</p>
<ul>
<li><b>建物を取って持ち続ける</b>：戦場には建物がいくつもあり、取っている間ポイントが入ります。時間がたつと新しい建物が開き、<b>真ん中の大きな建物がいちばんポイントが大きい</b>です（最初のしばらくは取れません）。</li>
<li><b>輸送隊（Baggage Train）を襲う</b>：戦場を動く輸送隊からもポイントが取れます。</li>
<li><b>地下の施設（Undercellar）</b>：後半に戦場のどこかに現れ、早く取るとまとまったポイントになります。</li>
<li><b>敵の部隊を倒す</b>：倒した分もポイントになりますが、勝ち負けを大きく左右するのは建物のポイントです。</li>
</ul>
<p><b>たくさん戦うより、建物を取る時間と集結の動きをそろえる方が大事</b>です。</p>

<h2>兵士は減る？</h2>
<p>聖剣争奪で倒された兵士は負傷の扱いで、戦場を出るときに無料で治ります。ふだんの戦闘より気軽に参加できるイベントです。</p>

<h2>報酬</h2>
<p>個人の報酬は<b>個人のポイントの順位</b>で決まります。負けても報酬（聖剣争奪のショップで使えるもの）はもらえます。</p>

<h2>始まる前に準備しておくこと</h2>
<ul>
<li><b>開始の時に部隊を城に戻しておく</b>：行軍中・治療中・援軍中の部隊は参加できません。</li>
<li><b>同盟から抜けない</b>：登録が終わるまでに同盟にいる必要があります。登録したのに来ない人がいると、その分レギオンの戦力が落ちます。</li>
<li><b>集結の役割を決めておく</b>：どの建物を誰が取りに行くか、集結を誰が主催するかを先に決めておくと動きやすくなります。集結の強さは主催する人の英雄・装備で決まりやすいので、強い人が主催するのが基本です。</li>
</ul>

<h2>EagleEye での使い方</h2>
<ul>
<li><b>開催中かどうか</b>：<a href="/swordland">聖剣のページ</a>とホームに、自分の王国の聖剣争奪の期間が出ます（MightPulse の日程から1日1回確認）。</li>
<li><b>対戦相手の登録</b>：組み合わせはゲームの外からは分からないので、同盟の R4・R5 に相手を登録してもらいます（R4・R5 が EagleEye を使っていない同盟はメンバーも登録できます）。登録すると、同盟のメンバー全員のホームに相手が出ます。</li>
<li><b>相手と比べる</b>：<a href="/alliance/compare">同盟比較</a>で、相手の同盟の上位の人を並べて比べられます。比較は「画像で共有」で同盟の Discord に貼れます。</li>
<li><b>過去の相手</b>：聖剣のページに、これまでの対戦相手が残ります。</li>
</ul>
<p class="gwarn">総力（同盟総力・個人の総力）は規模の数字で、強さとそのまま比例しません。相手の総力が大きくても、集結を主催するトップ層の育成で結果は大きく変わります（<a href="/reports/power-vs-mystic-2026-11">総力と秘境の試練の関係</a>）。</p>`
  },
  {
    slug: "swordland-summit-league",
    title: "聖剣頂上リーグとは？ ふつうの聖剣争奪との違いとシーズンの流れ",
    lead: "聖剣争奪をリーグ戦にした「聖剣頂上リーグ」のしくみを、ふつうの聖剣争奪との違いと、EagleEye で確認できた開催の傾向とあわせてまとめました。",
    points: ["聖剣争奪のしくみで、毎週対戦するシーズン制のリーグ", "EagleEye で日程を確認できた王国では、今のシーズンは 10/30〜12/15（約6週間）", "開催のない王国もある（EagleEye で確認できた範囲では新しい王国）"],
    body: () => `
<h2>どんなイベント？</h2>
<p>聖剣頂上リーグ（Swordland Summit League）は、<b>聖剣争奪の戦い方のまま、シーズンを通して毎週対戦するリーグ戦</b>です。1回の戦いは聖剣争奪と同じく1時間です。</p>

<h2>ふつうの聖剣争奪との違い</h2>
<ul>
<li><b>毎週ある</b>：聖剣争奪は毎週はありませんが、頂上リーグはシーズン中、毎週対戦があります。</li>
<li><b>ほかの王国の同盟とも当たる</b>：いくつかの王国をまとめた範囲（ゾーン）で組み合わせが決まります。リーグが開かれるには、その範囲に登録したレギオンが16以上必要です。</li>
<li><b>実力の近いグループに分かれる</b>：レギオンは部隊の戦力の順位で、いくつかの段階（ティア）に分けられます。</li>
<li><b>勝ち負けでリーグのポイントがたまる</b>：勝っても負けてもポイントが入り（予選では勝ちが4ポイント・負けが2ポイント）、シーズンの順位につながります。予選で負けたレギオンも、別のポイント戦に回ってシーズンを続けられます。</li>
</ul>

<h2>シーズンの長さと日程</h2>
<p>シーズンはおよそ6週間です。最初の約1週間が準備、そのあと毎週日曜の予選が4回、最後の約2週間が決勝です。</p>
<p><b>EagleEye で確認できたこと（${GUIDE_DATE} 時点）</b>：EagleEye に登録している人の王国のうち、頂上リーグの日程が出ている王国では、今のシーズンは<b>10月30日〜12月15日（約6週間半）</b>でした。毎週の対戦は月曜の9:00（日本時間）で区切られます。</p>

<h2>参加できる王国・同盟</h2>
<p>1つの同盟から2つまでレギオンを出せます。</p>
<p><b>EagleEye で確認できたこと（${GUIDE_DATE} 時点・16王国）</b>：頂上リーグの日程が出ていたのは王国番号 1524 以下の王国で、1910 以降の王国では出ていませんでした。</p>

<h2>準備しておくこと</h2>
<ul>
<li>聖剣争奪と同じく、<b>開始の時に部隊を城に戻しておく</b>こと、<b>集結の役割を決めておく</b>ことが大事です。</li>
<li>毎週あるので、<b>出場メンバーと控えを毎週そろえる</b>のが続けるコツです。</li>
</ul>

<h2>EagleEye での使い方</h2>
<ul>
<li><a href="/swordland">聖剣のページ</a>に、頂上リーグは聖剣争奪とは別の枠で出ます（同時に開催しているときは2つ並びます）。対戦相手は<b>毎週</b>登録し直します。</li>
<li>相手を登録すると、<a href="/alliance/compare">同盟比較</a>で相手の同盟と比べられます。ほかの王国の同盟とも比べられます。</li>
<li>聖剣のページの「過去の対戦相手」に、これまでの週の相手が残ります。</li>
</ul>`
  },
  {
    slug: "kvk",
    title: "KvK（王国対抗戦）とは？ 準備フェーズと戦闘フェーズの流れ",
    lead: "2つの王国が戦う KvK の流れを、準備フェーズ・戦闘フェーズに分けてまとめました。EagleEye で相手王国を見る方法も紹介します。",
    points: ["2つの王国が組み合わされ、まず準備フェーズでポイントを競う", "準備フェーズに勝った王国だけが、相手の王城を攻められる", "王城は同盟ごとの占領時間で勝ち負けが決まる"],
    body: () => `
<h2>どんなイベント？</h2>
<p>KvK（Kingdom of Power／王国対抗戦）は、<b>2つの王国が組み合わされて戦う</b>イベントです。大きく<b>準備フェーズ</b>と<b>戦闘フェーズ</b>に分かれます。参加できるのは、開設から70〜80日ほどたった王国からです。</p>

<h2>組み合わせ</h2>
<p>相手の王国は、王国の上位の領主の戦力をもとに決まります。細かい決め方は公開されていません。</p>
<p><b>EagleEye で分かったこと</b>：KvK シーズン23の全1,219組を調べたところ、総力が大きい方の王国が秘境の試練でも上とは限りませんでした（<a href="/reports/kvk-s23-matchups">KvK シーズン23の組み合わせ分析</a>）。総力だけで相手の強さは決まりません。</p>

<h2>準備フェーズ</h2>
<p>約5日間、日替わりのお題（建設・訓練・研究・消費など）をこなしてポイントを集め、王国どうしで合計を競います。<b>準備フェーズに勝った王国が、戦闘フェーズで相手の王城を攻める側になります</b>。負けた王国の王城は攻められる側です。</p>
<p>そのため、<b>準備フェーズの勝ち負けがとても大事</b>です。加速アイテムや資源を、その日のお題に合わせて使うのが基本です。</p>

<h2>戦闘フェーズ</h2>
<ul>
<li>準備フェーズに勝った王国は、決められた時間の間、相手の王国へ移動して攻められます。</li>
<li>勝ち負けは<b>相手の王城の占領時間</b>で決まります。占領時間は<b>同盟ごと</b>に数えられるので、同じ王国の2つの同盟が分けて占領するより、1つの同盟が長く持つ方が有利です。</li>
<li>王城のまわりの4つの砲台を取ると、王城にいる自分たちの部隊の殺傷力が上がり、有利になります。</li>
</ul>

<h2>準備しておくこと</h2>
<ul>
<li>準備フェーズのお題に合わせて、<b>加速アイテム・資源をためておく</b>。</li>
<li>戦闘フェーズに向けて、<b>兵士を育てる・病院の容量を確かめる</b>。</li>
<li>攻められる側になったら、<b>シールド（保護）の時間</b>を確かめておく。</li>
</ul>

<h2>EagleEye での使い方</h2>
<ul>
<li><a href="/kvk">KvK のページ</a>で、自分の王国の今の相手・スコアの推移・過去の結果が見られます（ADVANCED 以上）。</li>
<li>相手王国と<b>秘境の試練の1位の記録</b>を比べられます。総力より、集結を主催するトップ層の育成に近い目安です。</li>
<li>「📤 相手王国と比べて画像で共有」で、<a href="/kingdom/compare">王国比較</a>を画像にして王国の Discord に貼れます。</li>
<li>全王国の組み合わせは <a href="/kvk/matchups">KvK の組み合わせ</a>で見られます。</li>
</ul>
<p class="gwarn">EagleEye は KvK の勝ち負けを予想しません。数字は相手を知るための材料として使ってください。</p>`
  },
  // 2026-12-02 追加（AdSense の審査対応で読み物を増やす）。kingshotmastery.com・kingshot.net・kingshotguide.org を読み比べ、2つ以上で一致した内容だけを書いた。

  {
    date: "2026-12-02",
    slug: "mystic-trial",
    title: "秘境の試練とは？ 6種類のしくみと記録の見方",
    lead: "役場19で開く PvE「秘境の試練」の6種類の違い、挑戦の回数と報酬のしくみ、EagleEye で王国の記録を見るときの注意をまとめました。",
    points: ["6種類のステージが曜日ごとに開き、種類ごとに効く育成の要素が決まっている", "日曜の輝光の塔以外は用意された兵士で挑むので、兵士の数より育成の差が出やすい", "記録は種類ごとに進み方が違う。同じ種類・開設日数が近い王国どうしで比べる"],
    body: () => `
<h2>どんなイベント？</h2>
<p>秘境の試練（Mystic Trial）は、<b>ステージを1つずつクリアして先へ進む PvE（相手がコンピューターの戦い）</b>です。2025年10月のアップデートで追加されました。<b>役場がレベル19になると参加でき</b>、指揮所から入ります。</p>
<p>開設してまもない王国では、役場19になってもすぐには開きません。開設から日数がたつと開きます。</p>

<h2>6種類のステージと曜日</h2>
<p>ステージは6種類あり、<b>開く曜日と、効く育成の要素が種類ごとに決まっています</b>。ほかの要素をいくら育てても、その種類では効きません。</p>
<ul>
<li><b>闘技場（月・火）</b>：英雄・英雄装備・専用装備</li>
<li><b>生命の森（水・木）</b>：ペット（ペットのスキルは自動で効く）</li>
<li><b>水晶鉱山（水・木）</b>：領主宝石</li>
<li><b>知識の枢軸（金・土）</b>：研究（ふつうの研究と戦争学院の研究）</li>
<li><b>溶岩要塞（金・土）</b>：領主装備</li>
<li><b>輝光の塔（日）</b>：上のすべてに加えて、黄金テクノロジー研究・見た目（スキン）・VIP なども効く「総合」のステージ</li>
</ul>
<p>生命の森・水晶鉱山・溶岩要塞は、ペット・領主宝石・領主装備がまだ解放されていないと進められません。</p>

<h2>兵士の数より育成の差が出る</h2>
<p>輝光の塔以外の5種類では、<b>全員に同じレベル（Lv.10）の兵士が用意されます</b>。そのため、兵士をたくさん持っていても有利になりません。差がつくのは、その種類で効く育成の要素です。</p>
<p>輝光の塔だけは<b>自分の兵士</b>で挑みます。輝光の塔で兵士がけがをすることはありません。</p>
<p>英雄を選ぶ意味が大きいのは、英雄が効く闘技場と輝光の塔です。ほかの4種類では、英雄を入れ替えても結果はあまり変わりません。</p>

<h2>挑戦の回数</h2>
<p>種類ごとに<b>1日に挑戦できる回数に上限</b>があります。数えられるのは負けた回数なので、勝っている間は回数が減りません。回数は<b>UTC の0時（日本時間の朝9時）</b>に戻ります。</p>
<p>あと少しで勝てなかったときは、歩兵・騎兵・弓兵の比率を少し変えて試す人が多いです。まずは<b>歩兵を半分くらいにして、騎兵は少なめ</b>の比率から始めるのが基本です（細かい数字は種類によって変わります）。大きく負けるときは、比率より、その種類で効く育成が足りていないことがほとんどです。</p>

<h2>報酬のしくみ</h2>
<ul>
<li><b>初めてのクリアの報酬</b>：ステージを初めてクリアしたときに1回だけもらえます。</li>
<li><b>まとめて受け取る報酬（英語版の Raid）</b>：その種類で 1-10（1章の10ステージ目）をクリアすると使えるようになります。種類が開くたびに進み具合は最初からになりますが、それまでにクリアしたところまでの報酬をまとめて受け取れます。<b>ランキングの記録は消えません</b>。</li>
<li><b>マイルストーン報酬</b>：6種類のクリアでたまるポイントで、飾り（デコレーション）などがもらえます。</li>
<li><b>試練のショップ</b>：試練で手に入るクリスタルで、めずらしいアイテムと交換できます。</li>
</ul>
<p>そのため、<b>まず各種類で 1-10 をクリアする</b>のが最初の目標です。</p>

<h2>記録の見方（EagleEye で確認できたこと）</h2>
<p>EagleEye は、各王国の秘境の試練の上位10人の記録を集めています。記録は「章-ステージ」（1章は10ステージ）で書いています。</p>
<p><b>データレポート（2026-11-16 時点）</b>では、記録の順に並べて真ん中の王国の1位の記録は、輝光の塔で 70-1、闘技場で 66-8 でした。一方で生命の森は 26-9、知識の枢軸は 29-2 です。<b>種類によって進み方が大きく違うので、種類をまたいで数字を比べることはできません</b>（<a href="/reports/mystic-trial-distribution-2026-11">秘境の試練の記録の分布</a>）。</p>
<p>また、開設180日以内の王国と366日以上の王国では、輝光の塔の1位の平均が 34-8 と 84-6 で大きく違いました。<b>比べるなら、同じ種類で、開設日数が近い王国どうし</b>がおすすめです。</p>
<p>総力との関係も調べました。総力が大きい王国ほど記録も進んでいる傾向はありますが、比例はしていません。同じ時期に開設した王国の中でも、総力では目立たないのにトップの記録は上位、という王国がありました（<a href="/reports/power-vs-mystic-2026-11">総力と秘境の試練の関係</a>）。</p>

<h2>EagleEye での使い方</h2>
<ul>
<li><b>自分の王国の記録</b>：<a href="/kingdoms">王国一覧</a>から王国を選ぶと、「秘境の試練（強さの目安）」の欄で、6種類ごとの1位の記録・全王国の中での順位・上位10人の平均が見られます。</li>
<li><b>KvK の相手と比べる</b>：<a href="/kvk/matchups">KvK の組み合わせ</a>で、組み合わせごとに6種類の1位の記録を比べられます。</li>
<li><b>種類が開く時期の目安</b>：生命の森に関係するペットがいつ解放されるかは、<a href="/kingdom-timeline">王国タイムライン</a>で目安が見られます（コミュニティの資料による目安で、王国によって前後します）。</li>
<li><b>育成の計画</b>：闘技場で効く英雄は<a href="/hero-catalog">英雄カタログ</a>、輝光の塔で効く黄金テクノロジー研究は<a href="/tools/gold-tech">黄金研究計算</a>で調べられます。</li>
</ul>
<p class="gwarn">秘境の試練の記録は、総力より育成の強さに近い「目安」です。王国の記録は1位や上位10人の記録で、王国全体の強さを表すものではありません。EagleEye は勝ち負けを予想しません。</p>`
  },
  {
    date: "2026-12-02",
    slug: "bear-hunt",
    title: "熊狩りとは？ 集結の流れと準備しておくこと",
    lead: "同盟のみんなで熊に集結を出す「熊狩り」のしくみと、集結主・参加者それぞれの役割、始まる前に準備しておくことをまとめました。",
    points: ["同盟の R4・R5 が始める30分の PvE。熊は反撃せず、兵士はけがもしない", "集結主は自分の能力値と英雄3人のスキル、参加者は兵士と1人目の英雄の遠征スキル1つを出す", "攻撃と殺傷力が大事。弓兵を多めにし、罠の強化のための任務を毎日こなす"],
    body: () => `
<h2>どんなイベント？</h2>
<p>熊狩り（Bear Hunt／Bear Trap）は、<b>同盟のメンバーが熊に集結を出して、合計のダメージを競う PvE</b>です。1回は<b>30分</b>で、同盟の R4・R5 が時間を決めて始めます。開けるのは2日に1回くらいです。同盟には罠が2つあり、それぞれ別の時間に開けられます。</p>
<p>いちばんの特徴は、<b>熊が反撃してこない</b>ことです。兵士は死んだりけがをしたりしないので、何度でも気軽に集結に参加できます。</p>

<h2>大事な能力値</h2>
<p>熊は攻撃してこないので、防御や HP はほとんど役に立ちません。大事なのは<b>攻撃と殺傷力</b>です。中でも大事なのは殺傷力です。</p>
<p>兵種では<b>弓兵がいちばんダメージを出す</b>ので、集結の編成は弓兵を大部分にするのが基本です。英雄の世代が進むほど弓兵の割合を上げます。比率は、編成の画面に出るダメージの見込みがいちばん大きくなるように決めます。</p>

<h2>罠の強化（全員でできる準備）</h2>
<p>熊狩りの前に、メンバーは毎日の任務で<b>矢</b>を集め、罠に寄付します。罠が強化されると、<b>その熊狩りの集結すべての攻撃が上がります</b>。一人ひとりの量は小さくても、全員が任務をこなすかどうかで同盟全体のダメージが変わります。</p>

<h2>集結のしくみ：集結主と参加者</h2>
<p>熊狩りでいちばん大事なのが、<b>集結主（集結を始めた人）と参加者で、効くものが違う</b>ことです。</p>
<ul>
<li><b>集結主</b>：研究・領主装備・領主宝石・英雄装備・ペットなどの能力値と、<b>英雄3人すべてのスキル</b>が、集結全体に使われます。</li>
<li><b>参加者</b>：出すのは<b>自分の兵士</b>と、<b>1人目の英雄の、1つ目の遠征スキル</b>だけです。参加者自身の装備や研究は使われません。</li>
</ul>
<p>参加者のスキルは、集結全体で<b>4つまで</b>しか使われません。選ばれるのは<b>スキルのレベルが高いもの</b>です。そのため、ダメージに関係ないスキルでもレベルが高いと、役に立つスキルの枠を取ってしまいます。役に立たない英雄を1人目に置くくらいなら、英雄なしで兵士だけ送る方がよいです。</p>
<p>参加者の1人目に向くのは<b>アマデウス・チェンコ・インウー</b>（味方全部隊の殺傷力を上げる遠征スキル）です。確率で発動するスキルは、同じものを重ねても効果が増えません。</p>

<h2>30分の流れ</h2>
<ol>
<li><b>始まる前</b>：集結主になる人は、罠の近くに城を移しておきます。行軍の時間が短いほど、30分の間に何度も集結を出せます。</li>
<li><b>はじめ</b>：強い集結主から集結を開き、良いスキルを持つ参加者が先に入ります。一度にたくさん開くと、良いスキルが分かれてしまうので、開く順番を決めておく同盟が多いです。</li>
<li><b>途中</b>：兵士が戻ったら、すぐに次の集結に入ります。集結と集結の間に待ち時間はなく、かかるのは行軍の時間だけです。</li>
<li><b>最後の数分</b>：戻ってくる兵士の行き先を作るため、行ける人は全員が集結を開きます。</li>
</ol>
<p>集結がすぐ満員になってしまう同盟では、参加者1人が送る兵士の数に上限を決めて、たくさんの人が入れるようにする方法も紹介されています。</p>

<h2>報酬</h2>
<p>報酬は<b>与えたダメージの段階</b>で決まり、英雄装備の強化に使うハンマー（英語版の Forgehammer）が主な報酬です。英雄装備を育てるための大事な入手先なので、毎回参加するのがおすすめです。次の段階に届かないと分かったら、段階が近い仲間に集結の枠をゆずるのも手です。</p>

<h2>始まる前に準備しておくこと</h2>
<ul>
<li>毎日の任務をこなして、矢を罠に寄付しておく</li>
<li>採集に出ている部隊を城に戻しておく</li>
<li>熊狩り用の編成（弓兵を多め・1人目の英雄）をプリセットに保存しておく</li>
<li>攻撃・殺傷力が上がるアイテムやペットのスキルを、始まる直前に使う</li>
<li>R4・R5 からの集結主の割り当てや、兵士の数の上限を確かめておく</li>
</ul>

<h2>EagleEye での使い方</h2>
<ul>
<li><b>1人目の英雄を選ぶ</b>：<a href="/hero-catalog">英雄カタログ</a>で、英雄ごとの遠征スキルの効果と、初期値・最大値が見られます。EagleEye の英雄データ（2026-12-02 時点）では、<a href="/heroes/amadeus">アマデウス</a>・<a href="/heroes/chenko">チェンコ</a>・<a href="/heroes/yeonwoo">インウー</a>に「味方全部隊の総殺傷力が上がる」遠征スキル（5%〜25%）があります。</li>
<li><b>英雄を育てる計画</b>：星を上げるのに必要な欠片の数は<a href="/tools/hero-shards">英雄の欠片計算</a>で計算できます。</li>
<li><b>集結のしくみをくわしく</b>：熊狩り以外の集結や駐屯のことは、<a href="/guides/rally-garrison">集結と駐屯のしくみ</a>にまとめました。</li>
</ul>
<p class="gwarn">熊狩りのダメージは、集結主の育成と参加者のスキルの組み合わせで大きく変わります。総力が大きい同盟ほどダメージが出るとは限りません。</p>`
  },
  {
    date: "2026-12-02",
    slug: "rally-garrison",
    title: "集結と駐屯のしくみ：集結主と参加者で効くものの違い",
    lead: "KvK・聖剣争奪・熊狩りなどで使う「集結」と、仲間を守る「駐屯」のしくみを、集結主と参加者で何が効くのかを中心にまとめました。",
    points: ["集結では、集結主の能力値・装備と英雄3人のスキルが部隊全体に使われる", "参加者が出すのは兵士と、1人目の英雄の遠征スキル1つ（集結全体で上位4つまで）", "駐屯は大使館の容量まで仲間の兵士を受け入れるしくみ。守る編成は歩兵6割が基本"],
    body: () => `
<h2>集結とは？</h2>
<p>集結（ラリー）は、<b>一人が集結を開き、同盟の仲間が兵士を出し合って、まとめて一つの目標を攻める</b>しくみです。KvK の王城、聖剣争奪の建物、熊狩りの熊など、一人では届かない相手を攻めるときに使います。</p>
<p>集結に入れる兵士の合計（集結の容量）は、<b>集結主の指揮所のレベル</b>などで決まります。集結に参加できる人数は、同盟の研究で増やせます。</p>

<h2>集結主で効くもの</h2>
<p>集結でいちばん大事なのは、<b>集結主の強さが集結全体に使われる</b>ことです。</p>
<ul>
<li>研究・領主装備・領主宝石・英雄装備・ペット・アイテムなどの<b>能力値</b></li>
<li><b>英雄3人すべてのスキル</b>（遠征スキル）</li>
<li>集結主自身の兵士</li>
</ul>
<p>英雄の専用装備のスキルには、「集結部隊の攻撃力」「集結部隊の殺傷力」のように<b>集結のときに効くもの</b>があります。こうしたスキルは、自分が集結を主催するときに効きます。</p>

<h2>参加者で効くもの</h2>
<ul>
<li><b>送った兵士</b>：兵士の数と段階。兵士は集結主の能力値で戦います。</li>
<li><b>1人目の英雄の、1つ目の遠征スキル</b>：参加者のスキルは、集結全体で<b>4つまで</b>しか使われず、スキルのレベルが高いものが選ばれます。</li>
</ul>
<p>参加者の2人目・3人目の英雄のスキルは使われません。参加者自身の装備や研究も使われません。</p>
<p>そのため、<b>役に立たないスキルの英雄を1人目に置くと、良いスキルの枠を取ってしまう</b>ことがあります。集結の目的（攻める・熊狩りなど）に合ったスキルの英雄を1人目に置くか、合う英雄がいなければ英雄なしで兵士だけ送る、というのが基本です。</p>

<h2>だから「集結主の強さ」で結果が変わる</h2>
<p>このしくみから、集結の強さは<b>集結を主催するトップ層の育成</b>に大きく左右されます。KvK や聖剣争奪で「強い人が集結を主催するのが基本」と言われるのはこのためです。</p>
<p>総力は兵士や建物の点数を足した規模の数字なので、総力が大きい同盟や王国が、集結でも強いとは限りません。EagleEye が王国どうしを比べるときに、総力より秘境の試練の1位の記録を重く見ているのも、この考え方によるものです（<a href="/reports/power-vs-mystic-2026-11">総力と秘境の試練の関係</a>）。</p>

<h2>集結に参加している間の注意</h2>
<ul>
<li>KvK の王城の戦いでは、集結に参加している間は、その集結が終わるまで別の部隊を出せません。</li>
<li>集結は兵士がそろってから出発するので、<b>行軍の時間</b>も大事です。集結主の近くに城を移しておくと、何度も参加しやすくなります。</li>
<li>攻める集結の編成は、相手や世代によって変わります。集結主が決めた比率に合わせて兵士を送ります。</li>
</ul>

<h2>駐屯（防衛）とは？</h2>
<p>駐屯は、<b>仲間の城や建物に自分の兵士を送って、いっしょに守る</b>しくみです。</p>
<ul>
<li><b>仲間の城を守る</b>：受け入れられる兵士の数は、守られる側の<b>大使館のレベル</b>で決まり、レベルが上がるほど増えます。</li>
<li><b>建物を守る</b>：聖剣争奪などでは、取った建物に仲間が兵士を送って守ります。攻める役と守る役を分けて、取った建物にはすぐ守りの兵士を入れるのが基本です。</li>
</ul>
<p>守るときの編成は、<b>歩兵を6割</b>にするのが基本です。また、英雄の専用装備のスキルには「防衛部隊の攻撃力・殺傷力・HP」のように守るときに効くものがあり、建物などに駐屯しているときに効きます。</p>

<h2>EagleEye での使い方</h2>
<ul>
<li><b>英雄のスキルを調べる</b>：<a href="/hero-catalog">英雄カタログ</a>で、英雄ごとに討伐スキル・遠征スキル・専用装備スキルが見られます。EagleEye の英雄データ（2026-12-02 時点）では、アマデウスやローザなどに「集結部隊の攻撃力・殺傷力」、ジェベルやヒルデなどに「防衛部隊の殺傷力・HP」が上がる専用装備スキルがあります。</li>
<li><b>集結を主催するトップ層を比べる</b>：<a href="/alliance/compare">同盟比較</a>で、相手の同盟の上位の人を並べて比べられます。</li>
<li><b>王国のトップ層の目安</b>：<a href="/kingdoms">王国一覧</a>から王国を選ぶと、秘境の試練の記録が見られます。KvK の相手とは <a href="/kvk/matchups">KvK の組み合わせ</a>で比べられます。</li>
<li><b>熊狩りでの集結</b>：熊狩りならではの注意は<a href="/guides/bear-hunt">熊狩りとは？</a>にまとめました。</li>
</ul>
<p class="gwarn">集結や駐屯の細かい計算式は、ゲームの中では公開されていません。EagleEye は勝ち負けを予想しません。</p>`
  },
  {
    date: "2026-12-02",
    slug: "read-your-kingdom",
    title: "EagleEye で自分の王国を読む：王国ページの見方（王国1524の例）",
    lead: "王国ページの数字を上から順に、実際の王国（王国1524・2026-12-01 時点）を例に読み方をまとめました。",
    points: ["総力は規模の数字。全王国の順位と、開設時期が近い王国の中の順位を両方見る", "強さの目安は秘境の試練の1位の記録。全王国の中の順位で読む", "「この30日の動き」で、王国がいま何を伸ばしているかが分かる"],
    body: () => `
<h2>王国ページを開く</h2>
<p><a href="/kingdoms">王国一覧</a>で王国番号を押すか、トップの検索欄に番号を入れると、その王国のページ（例：<a href="/k/1524">王国1524</a>）が開きます。ログインしなくても見られます。データは毎日更新されます。</p>

<h2>1. 総力と7日間の数字</h2>
<p>いちばん上には、総力・7日間の総力増加・領主数などが並びます。王国1524は<b>総力61.5B</b>で、7日前より<b>+2.5B</b>でした。</p>
<p>「7日前比」と「7日間の総力増加」は別の数字です。7日前比は今の総力と7日前の総力の差、7日間の総力増加は<b>増えた分の合計</b>で、減った分は差し引かれていません（<a href="/reports/young-kingdom-growth-2026-11">新しい王国はどれくらい伸びる？</a>）。王国1524では、7日前比 +2.5B、7日間の総力増加 2.4B でした。</p>
<p>総力は兵士・建物・研究などの点数を足した<b>規模の数字</b>で、強さとそのまま比例しません。</p>

<h2>2. 王国の分析：2つの順位を見る</h2>
<p>「王国の分析」では、総力と7日間の伸びの順位を<b>2つのものさし</b>で出しています。</p>
<ul>
<li><b>全王国の中の順位</b>：王国1524は総力が全2,650王国中1,911位（下位28%）。古い王国ほど総力が大きくなるので、開設325日の王国1524はこの順位では下の方になります。</li>
<li><b>開設時期が近い王国の中の順位</b>：開設日数が前後30日以内の王国（王国1524では開設295〜355日の272王国）の中で、総力は233位、中央値より40%少ない位置でした。</li>
</ul>
<p>新しい王国を古い王国と同じものさしで比べると、実際より弱く見えます。<b>開設時期が近い王国の中の順位</b>で見ると、同じ時期に始まった王国の中での位置が分かります。</p>

<h2>3. 秘境の試練：強さの目安</h2>
<p>秘境の試練は、月〜土を全員同じ兵士で挑むので、兵士の数ではなく<b>英雄・装備・研究などの育成の差</b>が出る記録です（<a href="/guides/mystic-trial">秘境の試練とは？</a>）。王国ページでは6種類それぞれについて次の3つを出しています。</p>
<ul>
<li><b>1位の記録</b>：その王国でいちばん先まで進んだ人の記録（「章-ステージ」・1章は10ステージ）</li>
<li><b>全王国中の順位</b>：その1位の記録が、記録のある全王国の中で何位か</li>
<li><b>上位10人の平均</b>：王国のトップ層全体の目安</li>
</ul>
<p>王国1524は6種類すべてに記録があり、闘技場の1位は 61-6（1,852王国中1,513位）、上位10人の平均は 47-10 でした。どの種類も全王国の上位10%には入っていません。記録は種類によって進み方が違うので、<b>種類どうしで数字の大きさを比べず、全王国の中の順位</b>で読みます。</p>
<p>真ん中の王国では、上位10人の平均は1位の記録の83〜88%です（<a href="/reports/mystic-top-vs-top10-2026-12">1位と上位10人の平均</a>）。この割合を大きく下回る種類は、1位の人と2位以下の差が大きい種類です。</p>

<h2>4. この30日の動き</h2>
<p>30日前・7日前と比べた変化です。王国1524は30日で総力が<b>+5.5B（+9.9%）</b>。総力の内訳でいちばん伸びたのは<b>研究戦力（+18.3%）</b>、いちばん伸びが小さかったのは英雄戦力（−2.2%）でした。</p>
<p>開設181日を過ぎた王国では、研究戦力がいちばん伸びる王国が多数です（<a href="/reports/power-growth-breakdown-2026-12">この30日で総力のどこが伸びた？</a>）。自分の王国の伸びている項目が、同じ時期の王国と同じかどうかを見ると、王国の育ち方の特徴が分かります。</p>

<h2>5. 上位10人・同盟・KvK</h2>
<ul>
<li><b>個人総力の上位10人と同盟の上位5</b>：毎月取り直していて、見出しの横に取得した日を出しています。1位の同盟にどれだけ力が集まっているかは、古い王国ほど大きくなります（<a href="/reports/alliance-concentration-2026-12">王国の力は1位の同盟に集まっている？</a>）。</li>
<li><b>KvK</b>：今シーズンの対戦相手が出ます。相手との比較は <a href="/kvk/matchups">KvK の組み合わせ</a>で、6種類の秘境の試練の1位の記録で並べて見られます。</li>
</ul>

<h2>6. 関連する王国と王国タイムライン</h2>
<ul>
<li><b>総力が近い王国</b>・<b>近い番号の王国</b>：近い番号の王国は開設時期も近いので、同じ時期の王国と見比べるのに使えます。</li>
<li><b>王国タイムライン</b>：開設日数から、次に解放される英雄・ペット・マスター・黄金と、あと何日かが出ます。王国1524（開設325日）では、次は第6世代のペットと英雄（あと25日）でした。全体は<a href="/kingdom-timeline">王国タイムライン</a>、ペットは<a href="/pet-catalog">ペットカタログ</a>、マスターは<a href="/master-catalog">マスターカタログ</a>で見られます。</li>
</ul>

<h2>ログインするとできること</h2>
<p>無料のログイン（Discord）で、王国のランキングを100位まで・26種類で見られます。プレイヤーの詳細と育成の推移、最大6人の比較、気になるプレイヤーや王国のウォッチも使えます。</p>`
  }
];
if (GUIDES.map(g => g.slug).join(",") !== GUIDE_SLUGS.join(",")) throw new Error("GUIDE_SLUGS mismatch");
export const GUIDE_LIST = Object.freeze(GUIDES.map(({ slug, title, lead, points }) => ({ slug, title, lead, points })));
// 英語版はまだ一部の記事だけ（GUIDE_SLUGS_EN）。英語版がない記事は日本語版だけで、hreflang も出さない（i18n.js の EN_PAGES）。
if (GUIDES_EN.map(g => g.slug).join(",") !== GUIDE_SLUGS_EN.join(",")) throw new Error("GUIDES_EN slugs mismatch");
export const GUIDE_LIST_EN = Object.freeze(GUIDES_EN.map(({ slug, title, lead, points }) => ({ slug, title, lead, points })));
const NOTE_EN = `<p class="gnote">Researched by EagleEye (as of ${GUIDE_DATE}). Event rules can change with updates. EagleEye is an unofficial Kingshot service.</p>`;

const CSS = `<style>article h2{font-size:18px;margin:26px 0 8px}article p,article li{font-size:14px;line-height:1.9}article ul,article ol{padding-left:20px}.gmeta{font-size:12px;color:var(--ee-subtext)}.gpoints{border:1px solid var(--ee-border-soft);border-radius:12px;background:var(--ee-panel);padding:10px 14px 10px 30px;margin:12px 0}.gpoints li{font-size:13px}.gnote{margin-top:24px;font-size:11px;color:var(--ee-subtext);line-height:1.7}.gwarn{font-size:13px;padding:10px 12px;border-radius:10px;border:1px dashed var(--ee-border-soft)}.glist{display:grid;gap:10px}.gcard{display:block;padding:14px;border:1px solid var(--ee-border-soft);border-radius:12px;background:var(--ee-panel);text-decoration:none;color:inherit}.gcard b{display:block;font-size:15px;margin-bottom:4px}.gcard small{display:block;color:var(--ee-subtext);font-size:12px;line-height:1.6}.gcard em{display:inline-block;margin-top:6px;font-style:normal;font-size:12px;color:var(--ee-cyan)}</style>`;

export function renderGuidesIndex({ origin = "", lang = "ja" } = {}) {
  if (lang === "en") {
    const list = GUIDE_LIST_EN.map(g => `<a class="gcard" href="/en/guides/${g.slug}"><b>${esc(g.title)}</b><small>${esc(g.lead)}</small><em>Read →</em></a>`).join("");
    const body = `${CSS}<nav class="crumbs"><a href="/en">EagleEye</a> › Event basics</nav>
<h1>Event basics</h1><p class="lead">How the main Kingshot events work, and how to use EagleEye with them.</p>
<div class="glist">${list}</div>${NOTE_EN}`;
    const jsonLd = origin ? { "@context": "https://schema.org", "@graph": [
      { "@type": "CollectionPage", name: "Kingshot event basics", url: origin + "/en/guides", inLanguage: "en", mainEntity: { "@type": "ItemList", itemListElement: GUIDE_LIST_EN.map((g, i) => ({ "@type": "ListItem", position: i + 1, url: origin + "/en/guides/" + g.slug, name: g.title })) } },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "EagleEye", item: origin + "/en" }, { "@type": "ListItem", position: 2, name: "Event basics", item: origin + "/en/guides" }] }
    ] } : null;
    return shell({ title: "Kingshot event basics — Swordland Showdown, Summit League, KvK | EagleEye", description: "How Kingshot's Swordland Showdown, Swordland Summit League and KvK work.", canonical: origin + "/en/guides", body, jsonLd, origin, lang: "en" });
  }
  const list = GUIDE_LIST.map(g => `<a class="gcard" href="/guides/${g.slug}"><b>${esc(g.title)}</b><small>${esc(g.lead)}</small><em>読む →</em></a>`).join("");
  const body = `${CSS}<nav class="crumbs"><a href="/">EagleEye</a> › イベントの基本</nav>
<h1>イベントの基本</h1><p class="lead">キングショットの主なイベント（KvK・聖剣争奪・聖剣頂上リーグ・秘境の試練・熊狩り）の流れと、集結・駐屯のしくみ、EagleEye の王国ページの読み方をまとめた読み物です。数字の分析は <a href="/reports">データレポート</a> にあります。</p>
<div class="glist">${list}</div>${noteFor(GUIDE_DATE)}`;
  const jsonLd = origin ? { "@context": "https://schema.org", "@graph": [
    { "@type": "CollectionPage", name: "キングショット イベントの基本", url: origin + "/guides", inLanguage: "ja", mainEntity: { "@type": "ItemList", itemListElement: GUIDE_LIST.map((g, i) => ({ "@type": "ListItem", position: i + 1, url: origin + "/guides/" + g.slug, name: g.title })) } },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "EagleEye", item: origin + "/" }, { "@type": "ListItem", position: 2, name: "イベントの基本", item: origin + "/guides" }] }
  ] } : null;
  return shell({ title: "キングショット イベントの基本（KvK・聖剣争奪・秘境の試練・熊狩り・集結） | EagleEye", description: "キングショット（KingShot）の KvK・聖剣争奪・聖剣頂上リーグ・秘境の試練・熊狩りの流れと準備、集結と駐屯のしくみをまとめました。", canonical: origin + "/guides", body, jsonLd, origin });
}

export function renderGuide(slug, { origin = "", lang = "ja" } = {}) {
  if (lang === "en") {
    const g = GUIDES_EN.find(x => x.slug === slug);
    if (!g) return null;
    const others = GUIDES_EN.filter(x => x !== g).map(x => `<li><a href="/en/guides/${x.slug}">${esc(x.title)}</a></li>`).join("");
    const body = `${CSS}<nav class="crumbs"><a href="/en">EagleEye</a> › <a href="/en/guides">Event basics</a></nav>
<article><h1>${esc(g.title)}</h1><p class="gmeta">Published ${GUIDE_DATE} · EagleEye</p><p class="lead">${esc(g.lead)}</p>
<ul class="gpoints">${g.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul>
${g.body(GUIDE_DATE)}
${NOTE_EN}</article>
<h2>More guides</h2><ul>${others}</ul>`;
    const jsonLd = { "@context": "https://schema.org", "@graph": [
      { "@type": "Article", headline: g.title, description: g.lead, datePublished: GUIDE_DATE, dateModified: GUIDE_DATE, inLanguage: "en", author: { "@type": "Organization", name: "EagleEye" }, publisher: { "@type": "Organization", name: "EagleEye" }, mainEntityOfPage: origin + "/en/guides/" + g.slug },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "EagleEye", item: origin + "/en" }, { "@type": "ListItem", position: 2, name: "Event basics", item: origin + "/en/guides" }, { "@type": "ListItem", position: 3, name: g.title, item: origin + "/en/guides/" + g.slug }] }
    ] };
    return shell({ title: `${g.title} | Kingshot | EagleEye`, description: g.lead, canonical: origin + "/en/guides/" + g.slug, body, jsonLd, origin, lang: "en" });
  }
  const g = GUIDES.find(x => x.slug === slug);
  if (!g) return null;
  const others = GUIDES.filter(x => x !== g).map(x => `<li><a href="/guides/${x.slug}">${esc(x.title)}</a></li>`).join("");
  const body = `${CSS}<nav class="crumbs"><a href="/">EagleEye</a> › <a href="/guides">イベントの基本</a></nav>
<article><h1>${esc(g.title)}</h1><p class="gmeta">${g.date || GUIDE_DATE} 公開・EagleEye</p><p class="lead">${esc(g.lead)}</p>
<ul class="gpoints">${g.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul>
${g.body()}
${noteFor(g.date || GUIDE_DATE)}</article>
<h2>ほかの記事</h2><ul>${others}<li><a href="/reports">データレポート</a></li></ul>`;
  const jsonLd = { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", headline: g.title, description: g.lead, datePublished: g.date || GUIDE_DATE, dateModified: g.date || GUIDE_DATE, inLanguage: "ja", author: { "@type": "Organization", name: "EagleEye" }, publisher: { "@type": "Organization", name: "EagleEye" }, mainEntityOfPage: origin + "/guides/" + g.slug },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "EagleEye", item: origin + "/" }, { "@type": "ListItem", position: 2, name: "イベントの基本", item: origin + "/guides" }, { "@type": "ListItem", position: 3, name: g.title, item: origin + "/guides/" + g.slug }] }
  ] };
  return shell({ title: `${g.title}｜キングショット | EagleEye`, description: g.lead, canonical: origin + "/guides/" + g.slug, body, jsonLd, origin });
}

export { GUIDE_PATHS };
