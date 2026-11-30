// A8.net のバナー広告（GMOとくとくBB／ドコモ光・250x250）。2026-11-30 issue #431。
// ・文言は英語版ツール（/en/tools/*）の「日本語が残っていない」テストを通すため ASCII のみ。
// ・トップページ（日本語）と、主要ツール（欠片・黄金・黄金研究）の下部に置く。
// ・広告だと分かるよう「PR」を付け、リンクは rel="nofollow sponsored"。画像は遅延読み込み（レイアウトずれ防止に幅・高さを指定）。
// ・1x1 の計測ピクセルは A8.net の指定どおり。
const HREF = "https://px.a8.net/svt/ejp?a8mat=4BGXIP+53YYPE+50+54TT1D";
const IMG = "https://www22.a8.net/svt/bgt?aid=261130417309&wid=001&eno=01&mid=s00000000018031044000&mc=1";
const PIXEL = "https://www10.a8.net/0.gif?a8mat=4BGXIP+53YYPE+50+54TT1D";
// 2つ目: DMM バナー（100x60）。同じ枠の中に並べる。
const HREF2 = "https://px.a8.net/svt/ejp?a8mat=4BGXIM+DML78Y+1WP2+6H729";
const IMG2 = "https://www23.a8.net/svt/bgt?aid=261130414824&wid=001&eno=01&mid=s00000008903001088000&mc=1";
const PIXEL2 = "https://www17.a8.net/0.gif?a8mat=4BGXIM+DML78Y+1WP2+6H729";
const attr = s => String(s).replace(/&/g, "&amp;");

const STYLE = "<style>.a8-banner{margin:28px 0 8px;text-align:center}.a8-banner small{display:block;margin-bottom:6px;font-size:11px;color:var(--ee-subtext,#91a7bf)}.a8-banner a{display:inline-block;max-width:100%}.a8-banner .a8-item{display:block;margin-bottom:12px}.a8-banner img{max-width:100%;height:auto;border:0}</style>";

export function a8Banner() {
  return `${STYLE}<aside class="a8-banner" aria-label="PR"><small>PR</small><a href="${attr(HREF)}" rel="nofollow sponsored noopener" target="_blank"><img border="0" width="250" height="250" loading="lazy" alt="GMO Tokutoku BB (docomo Hikari)" src="${attr(IMG)}"></a><img border="0" width="1" height="1" alt="" src="${attr(PIXEL)}" style="position:absolute;width:1px;height:1px"><span class="a8-item"></span><a href="${attr(HREF2)}" rel="nofollow sponsored noopener" target="_blank"><img border="0" width="100" height="60" loading="lazy" alt="DMM" src="${attr(IMG2)}"></a><img border="0" width="1" height="1" alt="" src="${attr(PIXEL2)}" style="position:absolute;width:1px;height:1px"></aside>`;
}
