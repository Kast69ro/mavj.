/** Домен и путь, под которым лежит сайт. Меняются через .env при сборке. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://mavj.tj";
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Абсолютный URL страницы: absoluteUrl("/tcell/en/") → https://mavj.tj/tcell/en/ */
export const absoluteUrl = (path = "/") => `${SITE_URL}${BASE_PATH}${path}`;

/** Бэкенд с данными (операторы, призы, картинки). Картинки приходят как /api/uploads/… */
export const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "https://mavj.tj";

/** Путь из API → полный адрес: apiAsset("/api/uploads/x.png") → https://mavj.tj/api/uploads/x.png */
export const apiAsset = (url) => (url && url.startsWith("/") ? `${API_ORIGIN}${url}` : url || null);
