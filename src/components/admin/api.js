/* Общее для кабинетов операторов (/tcell/admin/, /zet/admin/). */

/** Бэкенд кабинетов. По умолчанию тот же домен (/api/…), как на mavj.tj.
    Для локальной разработки: NEXT_PUBLIC_ADMIN_API_ORIGIN=https://mavj.tj */
export const ADMIN_API = `${process.env.NEXT_PUBLIC_ADMIN_API_ORIGIN ?? ""}/api/tcell-admin`;

/** Ключ токена — общий у обоих кабинетов (так было в исходных страницах) */
export const TOKEN_KEY = "tcell_admin_token";

/** Хранилище токена: localStorage (Tcell) или sessionStorage (ZET). Ошибки доступа — молча, как в исходниках */
export function tokenStore(kind) {
  const storage = () => (kind === "local" ? window.localStorage : window.sessionStorage);
  return {
    get() {
      try { return storage().getItem(TOKEN_KEY); } catch { return null; }
    },
    set(t) {
      try { if (t) storage().setItem(TOKEN_KEY, t); else storage().removeItem(TOKEN_KEY); } catch { /* приватный режим и т. п. */ }
    },
  };
}

/** 992XXXXXXXXX → «+992 90 123 45 67» (Tcell: в виде частей, чтобы раскрасить +992) */
export function splitMsisdn(m) {
  const s = String(m || "");
  if (s.length !== 12) return null;
  const d = s.slice(3);
  return { code: "+992", rest: `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7)}` };
}
