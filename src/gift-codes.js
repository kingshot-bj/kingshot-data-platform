// ギフトコード（Issue #451・2026-12-03）。
// ・見つける：30分ごとに2つの公開リスト（kingshot.net・kingshotmastery.com の JSON）を読み、知らないコードを「候補（CANDIDATE）」として保存する。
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
  if (!force && Math.floor(now / 60) % GIFT_CODE_POLL_MINUTES >= 5) return { skipped: "NOT_THIS_TICK" };
  const { codes, errors } = await fetchGiftCodeSources(fetchImpl);
  const fresh = await saveDiscoveredGiftCodes(env.DB, codes, now);
  if (errors.length) console.warn("gift_code_source_failed", JSON.stringify(errors));
  if (fresh.length) console.log("gift_code_found", fresh.join(","));
  return { found: codes.length, fresh, errors };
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

export function renderGiftCodesPage(codes, { origin = "", now = Math.floor(Date.now() / 1000) } = {}) {
  const canonical = origin + "/gift-codes";
  const cards = codes.length ? codes.map(c => `<div class="gc-card"><div class="gc-code"><b>${esc(c.code)}</b><button type="button" class="gc-copy" data-code="${esc(c.code)}">コピー</button></div><small>${esc(fmtDate(c.first_seen_at))} に確認${c.expires_at ? `・期限 ${esc(fmtDate(c.expires_at))}` : "・期限の発表なし"}</small></div>`).join("")
    : '<div class="gc-empty">いま使えるコードは確認できていません。新しいコードは30分ごとに確認しています。</div>';
  const body = `<style>.gc-list{display:grid;gap:10px;margin:12px 0}.gc-card{padding:12px 14px;border:1px solid var(--ee-border-soft);border-radius:14px;background:var(--ee-panel)}.gc-code{display:flex;justify-content:space-between;align-items:center;gap:10px}.gc-code b{font-size:20px;letter-spacing:.04em;font-family:ui-monospace,monospace}.gc-copy{padding:6px 12px;border-radius:10px;border:1px solid var(--ee-border);background:transparent;color:var(--ee-text);font-weight:800}.gc-card small{color:var(--ee-subtext);font-size:12px}.gc-empty{padding:18px;border:1px dashed var(--ee-border-soft);border-radius:14px;color:var(--ee-subtext);text-align:center}article p,article li{font-size:14px;line-height:1.85}article ol{padding-left:20px}.gc-note{margin-top:22px;font-size:11px;color:var(--ee-subtext)}</style>
<nav class="crumbs"><a href="/">EagleEye</a> › ギフトコード</nav>
<article><h1>キングショット ギフトコード一覧</h1><p class="lead">いま使えるキングショット（KingShot）のギフトコードです。新しいコードは30分ごとに確認しています。</p>
<div class="gc-list">${cards}</div>
<h2>ギフトコードの使い方</h2>
<ol>
<li>公式の<a href="${OFFICIAL_GIFT_SITE}" rel="noopener" target="_blank">ギフトコード交換センター</a>を開きます。</li>
<li>プレイヤーID・王国番号・ギフトコードを入れて「交換確認」を押します。プレイヤーIDと王国は、ゲームの左上のアイコンを押すと出ます。</li>
<li>報酬はゲーム内のメールボックスに届きます。</li>
</ol>
<p>コードは大文字と小文字を区別します。1つのコードは1つのアカウントで1回だけ使えます。王国を移籍した直後は、今の王国の番号を入れてください。</p>
<h2>EagleEye で自動で受け取る</h2>
<p>EagleEye に領主IDを登録すると、新しいギフトコードを自動で受け取れるようになります（準備中）。登録は<a href="/my-player">マイページ</a>から無料でできます。</p>
<p class="gc-note">EagleEye 調べ（${esc(fmtDate(now))} 時点）。期限や報酬はゲームの運営の発表で変わることがあります。EagleEye はキングショットの非公式サービスです。</p></article>
<script>document.querySelectorAll(".gc-copy").forEach(function(b){b.onclick=function(){var c=b.dataset.code;(navigator.clipboard?navigator.clipboard.writeText(c):Promise.reject()).then(function(){b.textContent="コピーしました"},function(){b.textContent=c});setTimeout(function(){b.textContent="コピー"},2000)}})</script>`;
  const jsonLd = origin ? { "@context": "https://schema.org", "@graph": [
    { "@type": "WebPage", name: "キングショット ギフトコード一覧", url: canonical, inLanguage: "ja", dateModified: new Date(now * 1000).toISOString().slice(0, 10) },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "EagleEye", item: origin + "/" }, { "@type": "ListItem", position: 2, name: "ギフトコード", item: canonical }] }
  ] } : null;
  return shell({ title: "キングショット ギフトコード一覧（最新・使えるコード） | EagleEye", description: "キングショット（KingShot）でいま使えるギフトコードの一覧と、公式の交換センターでの使い方。新しいコードは30分ごとに確認しています。", canonical, body, jsonLd, origin });
}

// 管理画面（OWNER・ADMIN）：一覧・手で足す・止める。
export function renderAdminGiftCodesPage(codes) {
  const rows = codes.map(c => `<tr><td><b>${esc(c.code)}</b></td><td>${esc(c.status)}</td><td>${esc(c.sources)}</td><td>${esc(fmtDate(c.first_seen_at))}</td><td>${esc(c.expires_at ? fmtDate(c.expires_at) : "")}</td><td>${c.status === "DISABLED" ? `<button data-a="enable" data-c="${esc(c.code)}">戻す</button>` : `<button data-a="disable" data-c="${esc(c.code)}">止める</button>`}</td></tr>`).join("");
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>ギフトコード（管理） | EagleEye</title><style>body{margin:0;font-family:system-ui,sans-serif}.wrap{max-width:900px;margin:auto;padding:18px 16px 96px}table{width:100%;border-collapse:collapse;font-size:13px}td,th{padding:6px;border-bottom:1px solid var(--ee-border-soft,#334155);text-align:left}input,button{padding:8px 10px;border-radius:9px;border:1px solid var(--ee-border,#334155);background:transparent;color:inherit}.msg{margin:8px 0;color:var(--ee-subtext,#94a3b8)}</style></head><body><main class="wrap"><p><a href="/admin">← 管理画面</a></p><h1>ギフトコード</h1>
<p class="msg">2つの公開リスト（kingshot.net・kingshotmastery.com）を30分ごとに確認しています。リストより早く知ったコードは、ここから足せます。</p>
<p><input id="code" placeholder="コード（例：ABC123）" maxlength="32"> <button id="add">足す</button> <span id="msg" class="msg"></span></p>
<table><thead><tr><th>コード</th><th>状態</th><th>出典</th><th>見つけた日</th><th>期限</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="6">まだありません</td></tr>'}</tbody></table>
<script>function call(a,c){return fetch("/api/admin/gift-codes",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({action:a,code:c})}).then(function(r){return r.json()})}
document.getElementById("add").onclick=function(){call("add",document.getElementById("code").value).then(function(d){if(d.ok)location.reload();else document.getElementById("msg").textContent="失敗："+(d.error||"")})};
document.querySelectorAll("button[data-a]").forEach(function(b){b.onclick=function(){call(b.dataset.a,b.dataset.c).then(function(d){if(d.ok)location.reload();else alert("失敗："+(d.error||""))})}});</script></main></body></html>`;
}
