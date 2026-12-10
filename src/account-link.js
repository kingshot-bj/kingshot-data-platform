// Googleで作ったアカウントに Discord を連携する（2026-12-10・主人と決めた設計）。
// ・Googleの人は users.discord_id に仮のID「google:…」を持つ。連携すると、その仮IDを本物の Discord ID に一括で置き換える。
//   user_id は変わらないので、領主ID・着せ替え・招待特典など user_id で結んだものはそのまま。
// ・その Discord で別の EagleEye アカウントがすでにある場合は何も変えずに止める（自動で統合しない）。
// ・連携はあとから外せない。書き込みは連携するときの1回だけ（db.batch でまとめて）。
// ・ログの表（login_history・owner_audit_log など）は過去の記録なので書き換えない。
import { GOOGLE_ID_PREFIX, isDiscordUserId } from "./google-auth.js";

// [表, 列]。どれも discord_id でユーザーのデータを結んでいる表。
export const DISCORD_ID_TABLES = Object.freeze([
  ["kingdom_watchlists", "discord_id"],
  ["player_watchlists", "discord_id"],
  ["user_badge_state", "discord_id"],
  ["user_mission_daily", "discord_id"],
  ["session_revocations", "discord_id"]
]);

export function isGooglePseudoId(id) {
  return String(id ?? "").startsWith(GOOGLE_ID_PREFIX);
}

// 戻り値：{ ok: true } / { ok: false, error }。
export async function linkDiscordToGoogleUser(db, { userId, discordUser, now = Math.floor(Date.now() / 1000) }) {
  const discordId = String(discordUser?.id ?? "");
  if (!db || !userId || !isDiscordUserId(discordId)) return { ok: false, error: "INVALID_LINK_REQUEST" };
  const user = await db.prepare("SELECT user_id, discord_id, status FROM users WHERE user_id = ? LIMIT 1").bind(String(userId)).first();
  if (!user || user.status !== "ACTIVE") return { ok: false, error: "USER_NOT_ACTIVE" };
  if (!isGooglePseudoId(user.discord_id)) return { ok: false, error: "ALREADY_DISCORD" };
  const taken = await db.prepare("SELECT user_id FROM users WHERE discord_id = ? LIMIT 1").bind(discordId).first();
  if (taken) return { ok: false, error: "DISCORD_ALREADY_USED" };

  const pseudoId = String(user.discord_id);
  const statements = [
    db.prepare("UPDATE users SET discord_id = ?, username = ?, global_name = COALESCE(?, global_name), avatar = ?, updated_at = ? WHERE user_id = ? AND discord_id = ?")
      .bind(discordId, discordUser.username || null, discordUser.global_name || null, discordUser.avatar || null, now, String(userId), pseudoId),
    // 一意の制約がある表は OR IGNORE（本物の Discord ID 側に行が残っていても止まらない）。
    ...DISCORD_ID_TABLES.map(([table, column]) => db.prepare(`UPDATE OR IGNORE ${table} SET ${column} = ? WHERE ${column} = ?`).bind(discordId, pseudoId))
  ];
  // 表がまだ無い環境もあるので、users 以外は1つずつ失敗を許す。users の書き換えが先。
  await statements[0].run();
  for (const st of statements.slice(1)) await st.run().catch(() => null);
  return { ok: true, pseudoId };
}

export function accountLinkResultPage(error) {
  const msg = error === "DISCORD_ALREADY_USED"
    ? "このDiscordアカウントは、すでに別のEagleEyeアカウントで使われています。連携は行っていません（データは何も変わっていません）。<br>同じ領主IDを使いたいときは、お問い合わせから所有権サポートをご利用ください。"
    : error === "ALREADY_DISCORD"
      ? "このアカウントはすでにDiscordと連携しています。"
      : "連携できませんでした。もう一度ログインしてからお試しください。";
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Discord連携 | EagleEye</title></head><body><main style="max-width:640px;margin:0 auto;padding:28px 16px;line-height:1.7"><h1 style="font-size:22px">Discord連携</h1><p>${msg}</p><p><a href="/my-player">マイKingShotへ戻る →</a></p></main></body></html>`;
}

// マイKingShot に出す案内（Googleの人だけ）。
export const ACCOUNT_LINK_BOX = '<div class="card" id="ee-discord-link" style="margin:12px 0;padding:14px;border:1px solid var(--ee-border-soft,#223b57);border-radius:12px"><b>Discordを連携する</b><p style="margin:6px 0 10px;font-size:13px;line-height:1.6">今のアカウント（Googleログイン）にDiscordをつなげます。領主ID・ウォッチリスト・着せ替えはそのまま残り、KvK通知スレッド・運営からのお知らせDM・サポートが使えるようになります。連携後はGoogleでもDiscordでも同じアカウントに入れます。<br>※ 連携はあとから外せません。そのDiscordで別のEagleEyeアカウントを作っている場合は連携できません。</p><a class="btn" href="/api/auth/discord/link">Discordを連携する →</a></div>';

export function withAccountLinkBox(html, auth) {
  if (!auth || !isGooglePseudoId(auth.discord_id) || typeof html !== "string") return html;
  return html.replace('<h1 class="title">マイKingShot</h1>', '<h1 class="title">マイKingShot</h1>' + ACCOUNT_LINK_BOX);
}
