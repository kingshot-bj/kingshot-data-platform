// ギフトコード（Issue #451・2026-12-03）。
// ・見つける：5分ごとに公式 Discord の転送先（#ギフコ）、30分ごとに2つの公開リスト（kingshot.net・kingshotmastery.com の JSON）を読み、知らないコードを「候補（CANDIDATE）」として保存する。
//   片方が読めなくても、もう片方と手動の追加で続く。OWNER・ADMIN は手でコードを足せる。
// ・本物かどうかは公式の交換センターの返事で決める（交換の部分は後の PR）。それまでは「候補」のまま公開ページに出す。
// ・公開ページ /gift-codes：今使えるコード（リストに載っている・期限が切れていない・止めていない）。EagleEye 調べ。
import { shell } from "./public-pages.js";

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const GIFT_CODE_SOURCES = Object.freeze([
  { key: "kingshot.net", url: "https://kingshot.net/api/gift-codes" },
  { key: "kingshotmastery", url: "https://kingshotmastery.com/api/gift-codes" }
]);
export const GIFT_CODE_POLL_MINUTES = 30;
// リストから消えてこの時間がたったコードは公開ページに出さない（手で足したコードは除く）。
export const GIFT_CODE_LISTED_GRACE_SECONDS = 6 * 3600;
export const OFFICIAL_GIFT_SITE = "https://ks-giftcode.centurygame.com/";

export function normalizeGiftCode(value) {
  const code = String(value ?? "").trim().toUpperCase();
  return /^[A-Z0-9]{3,32}$/.test(code) ? code : "";
}

const toSeconds = v => {
  if (v == null || v === "") return null;
  const ms = typeof v === "number" ? v : Date.parse(String(v));
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : null;
};

// kingshot.net：{ data: { giftCodes: [{ code, expiresAt, createdAt }] } }（使えるコードだけが入っている）
export function parseKingshotNet(json) {
  const list = json?.data?.giftCodes;
  if (!Array.isArray(list)) throw new Error("kingshot.net: data.giftCodes がない");
  return list.map(x => ({ code: normalizeGiftCode(x?.code), expiresAt: toSeconds(x?.expiresAt) })).filter(x => x.code);
}

// kingshotmastery.com：{ codes: [{ code, status: "Active", displayExpiresAt }] }。Active だけ使う。
export function parseKingshotMastery(json) {
  const list = json?.codes;
  if (!Array.isArray(list)) throw new Error("kingshotmastery: codes がない");
  return list.filter(x => String(x?.status || "").toLowerCase() === "active").map(x => ({ code: normalizeGiftCode(x?.code), expiresAt: toSeconds(x?.expiresAt) })).filter(x => x.code);
}

const PARSERS = { "kingshot.net": parseKingshotNet, kingshotmastery: parseKingshotMastery };

// 2つのリストを読む。読めなかったリストは errors に入れて続ける。
export async function fetchGiftCodeSources(fetchImpl = fetch) {
  const found = new Map(), errors = [];
  for (const src of GIFT_CODE_SOURCES) {
    try {
      const res = await fetchImpl(src.url, { headers: { accept: "application/json", "user-agent": "EagleEye (eagleeye-ks.com)" } });
      if (!res.ok) throw new Error(`${src.key}: HTTP ${res.status}`);
      for (const x of PARSERS[src.key](await res.json())) {
        const cur = found.get(x.code) || { code: x.code, sources: [], expiresAt: null };
        cur.sources.push(src.key);
        if (x.expiresAt && (!cur.expiresAt || x.expiresAt < cur.expiresAt)) cur.expiresAt = x.expiresAt;
        found.set(x.code, cur);
      }
    } catch (error) {
      errors.push({ source: src.key, message: String(error?.message || error).slice(0, 200) });
    }
  }
  return { codes: [...found.values()], errors };
}

const mergeSources = (a, b) => [...new Set([...String(a || "").split(","), ...b].filter(Boolean))].sort().join(",");

// 見つけたコードを保存する。新しいコードの一覧を返す。
export async function saveDiscoveredGiftCodes(db, codes, now = Math.floor(Date.now() / 1000)) {
  if (!codes.length) return [];
  const { results = [] } = await db.prepare(`SELECT code, sources, expires_at FROM gift_codes WHERE code IN (${codes.map(() => "?").join(",")})`).bind(...codes.map(c => c.code)).all();
  const known = new Map(results.map(r => [r.code, r]));
  const stmts = [], fresh = [];
  for (const c of codes) {
    const k = known.get(c.code);
    if (!k) {
      fresh.push(c.code);
      stmts.push(db.prepare("INSERT INTO gift_codes (code, status, sources, first_seen_at, last_listed_at, expires_at, updated_at) VALUES (?, 'CANDIDATE', ?, ?, ?, ?, ?)").bind(c.code, mergeSources("", c.sources), now, now, c.expiresAt, now));
    } else {
      stmts.push(db.prepare("UPDATE gift_codes SET sources = ?, last_listed_at = ?, expires_at = COALESCE(?, expires_at), updated_at = ? WHERE code = ?").bind(mergeSources(k.sources, c.sources), now, c.expiresAt, now, c.code));
    }
  }
  // 期限を過ぎたコードは EXPIRED に
  stmts.push(db.prepare("UPDATE gift_codes SET status = 'EXPIRED', updated_at = ? WHERE status IN ('CANDIDATE', 'ACTIVE') AND expires_at IS NOT NULL AND expires_at <= ?").bind(now, now));
  await db.batch(stmts);
  return fresh;
}

// cron（5分ごと）から呼ぶ。30分に1回だけリストを読む。
export async function runGiftCodeDiscovery(env, { now = Math.floor(Date.now() / 1000), fetchImpl = fetch, force = false } = {}) {
  if (!env?.DB) return { skipped: "NO_DB" };
  const errors = [], codes = [];
  // 公式 Discord（#ギフコ）：毎回（5分ごと）
  try { codes.push(...(await fetchDiscordGiftCodes(env, { fetchImpl, now })).codes); }
  catch (error) { errors.push({ source: "discord", message: String(error?.message || error).slice(0, 200) }); }
  // 2つの公開リスト：30分に1回
  if (force || Math.floor(now / 60) % GIFT_CODE_POLL_MINUTES < 5) {
    const lists = await fetchGiftCodeSources(fetchImpl);
    codes.push(...lists.codes); errors.push(...lists.errors);
  } else if (!codes.length) return { skipped: "NOT_THIS_TICK", errors };
  const merged = new Map();
  for (const c of codes) { const m = merged.get(c.code); if (!m) merged.set(c.code, { ...c, sources: [...c.sources] }); else { m.sources.push(...c.sources); if (c.expiresAt && (!m.expiresAt || c.expiresAt < m.expiresAt)) m.expiresAt = c.expiresAt; } }
  const fresh = await saveDiscoveredGiftCodes(env.DB, [...merged.values()], now);
  if (errors.length) console.warn("gift_code_source_failed", JSON.stringify(errors));
  if (fresh.length) console.log("gift_code_found", fresh.join(","));
  return { found: merged.size, fresh, errors };
}

// ---- 公式 Discord（フォローして転送されてくる投稿）----
// 公式 Discord の #giveaway-n-code などを、EagleEye Support の #ギフコ（GIFT_CODE_DISCORD_CHANNEL_ID）にフォローしている。
// 5分ごとに、前回より新しい投稿を読む（ボットに「メッセージ履歴を読む」と MESSAGE CONTENT INTENT が必要）。
// 投稿の形：「Gift Code: MIDAUTUMN26」「Valid Until: September 29, 23:59 (UTC+0)」。ラベルの付いたコードだけを取る（ふつうの英単語を拾わない）。
const DISCORD_API = "https://discord.com/api/v10";
const CODE_LABEL_RE = /(?:gift\s*codes?|redeem\s*codes?|codes?|ギフトコード|交換コード|コード)\s*[:：]\s*[`*_]*([A-Za-z0-9]{3,32})/gi;
// ラベルのあとに来ても、コードではない言葉
const NOT_CODES = new Set(["HTTP", "HTTPS", "HERE", "REDEEM", "WEBSITE", "CHECK", "AVAILABLE", "CODES", "CODE", "BELOW", "ABOVE", "INGAME", "EXPIRED", "VALID", "UNTIL", "LINK"]);
const MONTHS = { january: 0, february: 1, march: 2, april: 3, may: 4, june: 5, july: 6, august: 7, september: 8, october: 9, november: 10, december: 11 };

// 「Valid Until: September 29, 23:59 (UTC+0)」→ 秒。年が書かれていなければ投稿の年（投稿より前になるなら次の年）。
export function parseValidUntil(text, postedAt) {
  const m = /valid\s*until\s*[:：]\s*([A-Za-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})?,?\s*(?:(\d{1,2}):(\d{2}))?\s*(?:\(?\s*UTC\s*([+-]\d{1,2})?\s*\)?)?/i.exec(String(text || ""));
  if (!m) return null;
  const month = MONTHS[m[1].toLowerCase()];
  if (month == null) return null;
  const posted = new Date((postedAt || 0) * 1000);
  let year = m[3] ? Number(m[3]) : posted.getUTCFullYear();
  const hh = m[4] != null ? Number(m[4]) : 23, mm = m[5] != null ? Number(m[5]) : 59, off = m[6] ? Number(m[6]) : 0;
  let t = Date.UTC(year, month, Number(m[2]), hh - off, mm, 59) / 1000;
  if (!m[3] && postedAt && t < postedAt - 86400) t = Date.UTC(year + 1, month, Number(m[2]), hh - off, mm, 59) / 1000;
  return Math.floor(t);
}

// 1つの投稿の文（本文・埋め込みの説明・フィールド）からコードを取り出す。
export function extractGiftCodesFromMessage(message) {
  const parts = [message?.content || ""];
  for (const e of message?.embeds || []) { parts.push(e?.title || "", e?.description || ""); for (const f of e?.fields || []) parts.push(`${f?.name || ""}: ${f?.value || ""}`); }
  const text = parts.join("\n");
  const postedAt = Math.floor(Date.parse(message?.timestamp || "") / 1000) || null;
  const expiresAt = parseValidUntil(text, postedAt);
  const codes = new Set();
  for (const m of text.matchAll(CODE_LABEL_RE)) { const c = normalizeGiftCode(m[1]); if (c && !NOT_CODES.has(c) && (/\d/.test(c) || c.length >= 6)) codes.add(c); }
  return [...codes].map(code => ({ code, expiresAt, postedAt }));
}

async function readFeedCursor(db, source) {
  const row = await db.prepare("SELECT cursor FROM gift_code_feed_state WHERE source = ?").bind(source).first();
  return row?.cursor || null;
}

// #ギフコ の新しい投稿からコードを読む。初めての回は直近の50件だけを見る。
export async function fetchDiscordGiftCodes(env, { fetchImpl = fetch, now = Math.floor(Date.now() / 1000) } = {}) {
  const channel = String(env?.GIFT_CODE_DISCORD_CHANNEL_ID || "").trim();
  if (!/^\d{15,22}$/.test(channel) || !env?.DISCORD_BOT_TOKEN || !env?.DB) return { skipped: "NOT_CONFIGURED", codes: [] };
  const after = await readFeedCursor(env.DB, "discord");
  const url = `${DISCORD_API}/channels/${channel}/messages?limit=50${after ? `&after=${after}` : ""}`;
  const res = await fetchImpl(url, { headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, "user-agent": "EagleEye (eagleeye-ks.com)" } });
  if (!res.ok) throw new Error(`discord: HTTP ${res.status}`);
  const messages = await res.json();
  if (!Array.isArray(messages) || !messages.length) return { codes: [], read: 0 };
  // 普通の投稿（人・Webhook・フォローの転送＝type 0 か 19）が1件でも本文も埋め込みも添付も無ければ、MESSAGE CONTENT INTENT がオフ。
  // カーソルは進めない（オンにしたら読み直す）。Discord の自動メッセージ（「〜をフォローしました」など）は本文があっても数えない（2026-12-03 の不具合）。
  const isPost = m => m.type == null || m.type === 0 || m.type === 19;
  const blank = m => !(m.content || "").trim() && !(m.embeds || []).length && !(m.attachments || []).length;
  if (messages.some(m => isPost(m) && blank(m))) { console.warn("gift_code_discord_no_content", "MESSAGE CONTENT INTENT がオフの可能性"); return { codes: [], read: messages.length, noContent: true }; }
  const found = new Map();
  for (const m of messages) for (const x of extractGiftCodesFromMessage(m)) {
    const cur = found.get(x.code);
    if (!cur || (x.expiresAt && (!cur.expiresAt || x.expiresAt < cur.expiresAt))) found.set(x.code, { code: x.code, sources: ["discord"], expiresAt: x.expiresAt });
  }
  const newest = messages.map(m => String(m.id)).sort((a, b) => (BigInt(a) > BigInt(b) ? -1 : 1))[0];
  await env.DB.prepare("INSERT INTO gift_code_feed_state (source, cursor, updated_at) VALUES ('discord', ?, ?) ON CONFLICT(source) DO UPDATE SET cursor = excluded.cursor, updated_at = excluded.updated_at").bind(newest, now).run();
  return { codes: [...found.values()], read: messages.length };
}

// 公開ページに出すコード：止めていない・期限内・リストに載っている（または手で足した）。
export async function listPublicGiftCodes(db, now = Math.floor(Date.now() / 1000)) {
  const { results = [] } = await db.prepare(
    "SELECT code, status, sources, first_seen_at, last_listed_at, expires_at, verified_at FROM gift_codes " +
    "WHERE status IN ('CANDIDATE', 'ACTIVE') AND (expires_at IS NULL OR expires_at > ?) AND (added_by_user_id IS NOT NULL OR last_listed_at >= ?) " +
    "ORDER BY first_seen_at DESC LIMIT 50"
  ).bind(now, now - GIFT_CODE_LISTED_GRACE_SECONDS).all();
  return results;
}

export async function listAllGiftCodes(db) {
  const { results = [] } = await db.prepare("SELECT code, status, sources, first_seen_at, last_listed_at, expires_at, verified_at, added_by_user_id, note, updated_at FROM gift_codes ORDER BY first_seen_at DESC LIMIT 200").all();
  return results;
}

// 管理：手で足す・止める・戻す。
export async function adminGiftCodeAction(db, { action, code, userId }, now = Math.floor(Date.now() / 1000)) {
  const c = normalizeGiftCode(code);
  if (!c) return { ok: false, status: 400, error: "INVALID_CODE_FORMAT" };
  if (action === "add") {
    await db.prepare("INSERT INTO gift_codes (code, status, sources, first_seen_at, last_listed_at, added_by_user_id, updated_at) VALUES (?, 'CANDIDATE', 'manual', ?, ?, ?, ?) ON CONFLICT(code) DO UPDATE SET status = CASE WHEN gift_codes.status = 'DISABLED' THEN 'CANDIDATE' ELSE gift_codes.status END, added_by_user_id = excluded.added_by_user_id, updated_at = excluded.updated_at").bind(c, now, now, String(userId || ""), now).run();
    return { ok: true, code: c };
  }
  if (action === "disable" || action === "enable") {
    const r = await db.prepare(`UPDATE gift_codes SET status = ?, updated_at = ? WHERE code = ?${action === "enable" ? " AND status = 'DISABLED'" : ""}`).bind(action === "disable" ? "DISABLED" : "CANDIDATE", now, c).run();
    return r?.meta?.changes ? { ok: true, code: c } : { ok: false, status: 404, error: "NOT_FOUND" };
  }
  return { ok: false, status: 400, error: "UNKNOWN_ACTION" };
}

const fmtDate = s => s ? new Date(s * 1000).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric" }) : "";
// 期限は日本時間の日時まで（例：12/31 23:59 UTC → 2027/1/1 8:59）。日付だけだと「1日ずれた」ように見えるため。
const fmtDateTime = s => s ? new Date(s * 1000).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";

export function renderGiftCodesPage(codes, { origin = "", now = Math.floor(Date.now() / 1000) } = {}) {
  const canonical = origin + "/gift-codes";
  const cards = codes.length ? codes.map(c => `<div class="gc-card"><div class="gc-code"><b>${esc(c.code)}</b><button type="button" class="gc-copy" data-code="${esc(c.code)}">コピー</button></div><small>${esc(fmtDate(c.first_seen_at))} に確認${c.expires_at ? `・${esc(fmtDateTime(c.expires_at))}まで（日本時間）` : "・期限の発表なし"}</small></div>`).join("")
    : '<div class="gc-empty">いま使えるコードは確認できていません。新しいコードは公式の発表を5分ごとに確認しています。</div>';
  const body = `<style>.gc-list{display:grid;gap:10px;margin:12px 0}.gc-card{padding:12px 14px;border:1px solid var(--ee-border-soft);border-radius:14px;background:var(--ee-panel)}.gc-code{display:flex;justify-content:space-between;align-items:center;gap:10px}.gc-code b{font-size:20px;letter-spacing:.04em;font-family:ui-monospace,monospace}.gc-copy{padding:6px 12px;border-radius:10px;border:1px solid var(--ee-border);background:transparent;color:var(--ee-text);font-weight:800}.gc-card small{color:var(--ee-subtext);font-size:12px}.gc-empty{padding:18px;border:1px dashed var(--ee-border-soft);border-radius:14px;color:var(--ee-subtext);text-align:center}article p,article li{font-size:14px;line-height:1.85}article ol{padding-left:20px}.gc-note{margin-top:22px;font-size:11px;color:var(--ee-subtext)}</style>
<nav class="crumbs"><a href="/">EagleEye</a> › ギフトコード</nav>
<article><h1>キングショット ギフトコード一覧</h1><p class="lead">いま使えるキングショット（KingShot）のギフトコードです。新しいコードは公式の発表を5分ごとに確認しています。</p>
<div class="gc-list">${cards}</div>
<h2>ギフトコードの使い方</h2>
<ol>
<li>公式の<a href="${OFFICIAL_GIFT_SITE}" rel="noopener" target="_blank">ギフトコード交換センター</a>を開きます。</li>
<li>プレイヤーID・王国番号・ギフトコードを入れて「交換確認」を押します。プレイヤーIDと王国は、ゲームの左上のアイコンを押すと出ます。</li>
<li>報酬はゲーム内のメールボックスに届きます。</li>
</ol>
<p>コードは大文字と小文字を区別します。1つのコードは1つのアカウントで1回だけ使えます。王国を移籍した直後は、今の王国の番号を入れてください。</p>
<h2>EagleEye で自動で受け取る</h2>
<p>ADVANCED 以上の会員で、領主IDを登録している方は、新しいギフトコードを EagleEye が自動で交換します。報酬はゲーム内のメールで受け取れます。領主IDの登録は<a href="/my-player">マイページ</a>からできます。</p>
<p class="gc-note">EagleEye 調べ（${esc(fmtDate(now))} 時点）。期限や報酬はゲームの運営の発表で変わることがあります。EagleEye はキングショットの非公式サービスです。</p></article>
<script>document.querySelectorAll(".gc-copy").forEach(function(b){b.onclick=function(){var c=b.dataset.code;(navigator.clipboard?navigator.clipboard.writeText(c):Promise.reject()).then(function(){b.textContent="コピーしました"},function(){b.textContent=c});setTimeout(function(){b.textContent="コピー"},2000)}})</script>`;
  const jsonLd = origin ? { "@context": "https://schema.org", "@graph": [
    { "@type": "WebPage", name: "キングショット ギフトコード一覧", url: canonical, inLanguage: "ja", dateModified: new Date(now * 1000).toISOString().slice(0, 10) },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "EagleEye", item: origin + "/" }, { "@type": "ListItem", position: 2, name: "ギフトコード", item: canonical }] }
  ] } : null;
  return shell({ title: "キングショット ギフトコード一覧（最新・使えるコード） | EagleEye", description: "キングショット（KingShot）でいま使えるギフトコードの一覧と、公式の交換センターでの使い方。新しいコードは公式の発表を5分ごとに確認しています。", canonical, body, jsonLd, origin });
}

// 管理画面（OWNER・ADMIN）：一覧・手で足す・止める。
const STATUS_JA = { SUCCESS: "成功", ALREADY: "交換済み", USER_ERROR: "ID誤り", CODE_INVALID: "コード無効", CODE_EXPIRED: "期限切れ", BUSY: "混雑", TIMEOUT: "時間切れ", UNKNOWN: "不明", PENDING: "待ち" };
const CODE_STATUS_JA = { CANDIDATE: ["未確認", "warn"], ACTIVE: ["使える", "ok"], DISABLED: ["止めた", "off"], EXPIRED: ["期限切れ", "off"], INVALID: ["無効", "off"] };
// スマホで見る前提（主人 2026-12-03「この画面見にくすぎやろ」）：表をやめて 1 コード 1 枚のカードにし、入力欄は横幅いっぱいに並べる。
const SKIP_JA = { NO_CODES: "配れるコードがない（未確認か使えるで、期限内のもの）", LOCKED: "前の回がまだ動いていた", NOT_CONFIGURED: "ブラウザ（BROWSER）の設定がない" };
// 最後に動いた回の結果を、主人が読める文にする（なぜ配られていないかが分かるように）
export function describeLastRun(r, { anyHistory = false } = {}) {
  if (!r) return "まだ一度も動いていません（オンにしてから最初の 5 分を待つか、cron が動いていない）";
  const when = fmtDateTime(r.at);
  if (r.error) return `${when}：エラーで止まりました（${r.error}）`;
  if (r.skipped) return `${when}：配りませんでした — ${SKIP_JA[r.skipped] || r.skipped}`;
  const done = Object.entries(r.codes || {}).map(([c, n]) => `${c}（${Object.entries(n).map(([k, v]) => `${STATUS_JA[k] || k} ${v}`).join("・")}）`);
  if (done.length) return `${when}：${r.processed || 0} 件交換 — ${done.join("、")}`;
  const t = Object.entries(r.targets || {});
  if (t.length && t.every(([, x]) => !x.members && !x.alliances) && !anyHistory) return `${when}：配る相手がいません（ADVANCED 以上で領主IDを登録した会員も、登録した同盟のメンバー表も 0 人。同盟はメンバー表が保存されている必要があります）`;
  return `${when}：今回は配る分がありませんでした（配れる相手には配り終わっています）`;
}
export function renderAdminGiftCodesPage(codes, summary = { on: false, byCode: {} }, { canManageAlliances = false, alliances = [] } = {}) {
  const history = summary.history || [];
  const histRows = history.map(h => `<li data-code="${esc(h.code)}" data-st="${esc(h.status)}"><span class="h-when">${esc(fmtDateTime(h.updated_at))}</span><b>${esc(h.code)}</b><span class="badge ${h.status === "SUCCESS" || h.status === "ALREADY" ? "ok" : h.status === "PENDING" || h.status === "BUSY" || h.status === "TIMEOUT" ? "warn" : "off"}">${esc(STATUS_JA[h.status] || h.status)}</span><span class="h-who">${esc(h.nick_name || "")} <small>${esc(h.governor_id)}${h.kingdom_id ? ` ・ 王国 ${esc(h.kingdom_id)}` : ""}${String(h.requested_by || "").startsWith("alliance:") ? ` ・ 同盟 ${esc(String(h.requested_by).split(":")[2] || "")}` : ""}${h.attempts > 1 ? ` ・ ${esc(h.attempts)} 回目` : ""}${h.status !== "SUCCESS" && h.status !== "ALREADY" && (h.msg || h.err_code) ? `<br>公式の返事：${esc([h.err_code, h.msg].filter(Boolean).join(" "))}` : ""}</small></span></li>`).join("");
  const histCodes = [...new Set(history.map(h => h.code))];
  const dist = code => Object.entries((summary.byCode || {})[code] || {}).map(([k, n]) => `${STATUS_JA[k] || k} ${n}`).join("・");
  const badge = st => { const [ja, tone] = CODE_STATUS_JA[st] || [st, "off"]; return `<span class="badge ${tone}">${esc(ja)}</span>`; };
  const cards = codes.map(c => {
    const d = dist(c.code);
    const btn = c.status === "DISABLED" ? `<button data-a="enable" data-c="${esc(c.code)}">戻す</button>` : `<button class="danger" data-a="disable" data-c="${esc(c.code)}">止める</button>`;
    return `<li class="code"><div class="code-top"><b class="code-name">${esc(c.code)}</b>${badge(c.status)}${btn}</div>
<dl><dt>見つけた日</dt><dd>${esc(fmtDate(c.first_seen_at))}</dd><dt>期限</dt><dd>${esc(c.expires_at ? fmtDate(c.expires_at) : "不明")}</dd><dt>出典</dt><dd>${esc(String(c.sources || "").split(",").join("・"))}</dd>${d ? `<dt>配布の結果</dt><dd>${esc(d)}</dd>` : ""}</dl></li>`;
  }).join("");
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>ギフトコード（管理） | EagleEye</title><style>
body{margin:0;font-family:system-ui,sans-serif}.wrap{max-width:720px;margin:auto;padding:18px 16px 110px;box-sizing:border-box}
h1{font-size:22px;margin:6px 0 4px}h2{font-size:16px;margin:0 0 6px}
.card{border:1px solid var(--ee-border-soft,#334155);border-radius:14px;padding:14px;margin:14px 0;background:var(--ee-panel,transparent)}
.msg{margin:6px 0;color:var(--ee-subtext,#94a3b8);font-size:13px;line-height:1.6}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.row input{flex:1 1 140px;min-width:0}
input,button{font-size:15px;padding:10px 12px;border-radius:10px;border:1px solid var(--ee-border,#334155);background:transparent;color:inherit;box-sizing:border-box}
button{white-space:nowrap;cursor:pointer}button.primary{background:var(--ee-blue,#2563eb);border-color:transparent;color:#fff}button.danger{color:var(--ee-danger,#f87171)}
.state{font-size:15px}.state b.on{color:var(--ee-success,#4ade80)}
ul.codes,ul.al{list-style:none;padding:0;margin:0}ul.al li{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--ee-border-soft,#334155)}
li.code{border:1px solid var(--ee-border-soft,#334155);border-radius:12px;padding:12px;margin:10px 0}
.code-top{display:flex;align-items:center;gap:8px}.code-name{font-size:17px;letter-spacing:.03em;word-break:break-all;flex:1}
.badge{font-size:12px;padding:3px 8px;border-radius:999px;border:1px solid currentColor}.badge.ok{color:var(--ee-success,#4ade80)}.badge.warn{color:var(--ee-gold,#fbbf24)}.badge.off{color:var(--ee-subtext,#94a3b8)}
dl{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:10px 0 0;font-size:13px}dt{color:var(--ee-subtext,#94a3b8)}dd{margin:0;word-break:break-all}
pre{white-space:pre-wrap;word-break:break-all;font-size:12px}
select{font-size:14px;padding:8px 10px;border-radius:10px;border:1px solid var(--ee-border,#334155);background:transparent;color:inherit;flex:1 1 140px}
ul.hist{list-style:none;padding:0;margin:10px 0 0}ul.hist li{display:grid;grid-template-columns:auto auto 1fr;justify-items:start;gap:2px 10px;padding:9px 0;border-bottom:1px solid var(--ee-border-soft,#334155);font-size:14px;align-items:center}
.h-when{color:var(--ee-subtext,#94a3b8);font-size:12px;grid-column:1/-1}.h-who{grid-column:1/-1;font-size:13px;word-break:break-all}.h-who small{color:var(--ee-subtext,#94a3b8)}
</style></head><body><main class="wrap"><p><a href="/admin">← 管理画面</a></p><h1>ギフトコード</h1>
<p class="msg">公式 Discord（EagleEye Support の #ギフコ に転送）を5分ごと、2つの公開リスト（kingshot.net・kingshotmastery.com）を30分ごとに確認しています。</p>
<section class="card"><h2>自動配布</h2>
<p class="state">いまの状態：<b id="autoState" class="${summary.on ? "on" : ""}">${summary.on ? "オン" : "オフ"}</b></p>
<p class="msg">オンにすると、5分ごとに、領主IDを登録している ADVANCED 以上の会員と、下の同盟のメンバー全員へ、使えるコードを公式の交換センターで交換します（1秒に5件ぶん・1回あたり約2分まで）。まだ確かめていないコードは、まず1人で試してから配ります。</p>
<p class="msg"><b>最後に動いた回：</b>${esc(describeLastRun(summary.lastRun, { anyHistory: history.length > 0 }))}</p>
<button id="autoBtn" class="${summary.on ? "danger" : "primary"}" data-a="${summary.on ? "auto-off" : "auto-on"}">${summary.on ? "オフにする" : "オンにする"}</button></section>
<section class="card"><h2>コード（${codes.length}）</h2>
<p class="msg">リストより早く知ったコードは、ここから足せます。</p>
<div class="row"><input id="code" placeholder="コード（例：ABC123）" maxlength="32" autocapitalize="characters"><button id="add" class="primary">足す</button></div><p id="msg" class="msg"></p>
<ul class="codes">${cards || '<li class="msg">まだありません</li>'}</ul></section>
<section class="card"><h2>配布の履歴</h2>
<p class="msg">新しい順に最大 100 件。1人・1コードにつき最後の結果を出します。</p>
${history.length ? `<div class="row"><select id="hcode"><option value="">すべてのコード</option>${histCodes.map(c => `<option>${esc(c)}</option>`).join("")}</select><select id="hst"><option value="">すべての結果</option><option value="SUCCESS">成功</option><option value="ALREADY">交換済み</option><option value="NG">うまくいかなかった</option></select></div><ul class="hist">${histRows}</ul>` : '<p class="msg">まだ1件も配っていません。理由は「自動配布」の「最後に動いた回」を見てください。</p>'}</section>
<section class="card"><h2>同盟ごとの配布</h2>
<p class="msg">登録した同盟は、保存済みのメンバー表にいる全員（EagleEye を使っていない人も）に配ります。同盟はタグ（例：Pen）か同盟IDで指定します。追加・削除はオーナー・管理者ができます。</p>
<ul class="al">${alliances.length ? alliances.map(a => `<li><span>王国 ${esc(a.kid)} ・ <b>${esc(a.alliance)}</b></span>${canManageAlliances ? ` <button class="danger" data-al="remove" data-kid="${esc(a.kid)}" data-tag="${esc(a.alliance)}">外す</button>` : ""}</li>`).join("") : '<li class="msg">まだありません</li>'}</ul>
${canManageAlliances ? '<div class="row" style="margin-top:10px"><input id="akid" placeholder="王国" inputmode="numeric" maxlength="5" style="flex:0 1 90px"><input id="atag" placeholder="同盟タグ・同盟ID" maxlength="20"><button id="aadd" class="primary">足す</button></div>' : ""}</section>
<section class="card"><h2>試しに交換（1人ぶん）</h2>
<p class="msg">公式の交換センターで本当に交換します。返事の番号を確かめるためのものです（自分のIDで試してください）。結果はコードの状態にも反映します。</p>
<div class="row"><input id="tcode" placeholder="コード" maxlength="32" autocapitalize="characters"></div>
<div class="row" style="margin-top:8px"><input id="tfid" placeholder="プレイヤーID" inputmode="numeric" maxlength="12"><input id="tkid" placeholder="王国" inputmode="numeric" maxlength="5" style="flex:0 1 90px"></div>
<div class="row" style="margin-top:8px"><button id="tgo" class="primary">交換する</button></div>
<pre id="tres" class="msg"></pre></section>
<script>function call(a,c){return fetch("/api/admin/gift-codes",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({action:a,code:c})}).then(function(r){return r.json()})}
document.getElementById("autoBtn").onclick=function(){var b=this;if(b.dataset.a==="auto-on"&&!confirm("登録者全員への自動配布をオンにしますか？"))return;fetch("/api/admin/gift-codes",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({action:b.dataset.a})}).then(function(r){return r.json()}).then(function(d){if(d.ok)location.reload();else alert("失敗："+(d.error||""))})};
function al(action,kid,tag){return fetch("/api/admin/gift-codes",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({action:"alliance-"+action,kid:kid,alliance:tag})}).then(function(r){return r.json()}).then(function(d){if(d.ok)location.reload();else alert("失敗："+(d.error||""))})}
var aadd=document.getElementById("aadd");if(aadd)aadd.onclick=function(){al("add",document.getElementById("akid").value,document.getElementById("atag").value)};
document.querySelectorAll("button[data-al]").forEach(function(b){b.onclick=function(){if(confirm("この同盟への配布をやめますか？"))al("remove",b.dataset.kid,b.dataset.tag)}});
document.getElementById("tgo").onclick=function(){var r=document.getElementById("tres");r.textContent="交換中…（ブラウザを開くので10〜20秒かかります）";fetch("/api/admin/gift-codes",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({action:"test-redeem",code:document.getElementById("tcode").value,fid:document.getElementById("tfid").value,kid:document.getElementById("tkid").value})}).then(function(x){return x.json()}).then(function(d){r.textContent=JSON.stringify(d,null,2)}).catch(function(e){r.textContent="失敗："+e})};
document.getElementById("add").onclick=function(){call("add",document.getElementById("code").value).then(function(d){if(d.ok)location.reload();else document.getElementById("msg").textContent="失敗："+(d.error||"")})};
var hc=document.getElementById("hcode"),hs=document.getElementById("hst");function hf(){var c=hc.value,t=hs.value;document.querySelectorAll("ul.hist li").forEach(function(li){var st=li.dataset.st,ok=(!c||li.dataset.code===c)&&(!t||(t==="NG"?st!=="SUCCESS"&&st!=="ALREADY":st===t));li.style.display=ok?"":"none"})}if(hc){hc.onchange=hf;hs.onchange=hf}
document.querySelectorAll("button[data-c][data-a]").forEach(function(b){b.onclick=function(){call(b.dataset.a,b.dataset.c).then(function(d){if(d.ok)location.reload();else alert("失敗："+(d.error||""))})}});</script></main></body></html>`;
}
