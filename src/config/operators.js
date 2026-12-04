/* ─────────────────────────────────────────
   ОПЕРАТОРЫ

   В сайте — только список кодов (их шесть, меняются редко): для каждого собирается страница /<код>/.
   Всё остальное — название, статус, цвета, логотип, период, призы, правила, топ, победители —
   приходит из GET /api/public/operators/{код} (src/lib/operatorPublic.js).
   Новый оператор: добавьте код сюда и пересоберите сайт.
───────────────────────────────────────── */
export const OPERATOR_CODES = ["babilon", "megafon", "tcell", "zet", "omobile", "anor"];

/** Кабинеты операторов /<код>/admin/ (src/app/[slug]/admin) */
export const ADMIN_CODES = ["tcell", "zet"];

/** Цвета главной и запасные — если API недоступен */
export const MAIN_THEME = {
  accent: "#1d4ed8",
  accentHover: "#1e3fae",
  accentText: "#1d4ed8",
  onAccent: "#ffffff",
  accentSoft: "#e6ecfd",
  accentOnDark: "#6b9bff",
  deep: "#0a1433",
  screen: "#1e3a8a",
};

/* ── цвета оператора из API → все CSS-переменные страницы ── */
const hex = (c) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(c || "").trim());
  return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null;
};
const toHex = (rgb) => `#${rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
/** a и b смешаны: t = доля b */
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];
const INK = [11, 20, 48];

/** Затемнять цвет, пока текст этим цветом на белом не станет читаемым (контраст ≥ 4.5) */
function readableOnWhite(rgb) {
  let c = rgb;
  for (let i = 0; i < 12 && contrast(c, WHITE) < 4.5; i++) c = mix(c, BLACK, 0.12);
  return c;
}

/**
 * color_active (акцент: кнопки, заголовки, выделение) и color_bg (фон блоков) → тема страницы.
 * Нет цветов в API — MAIN_THEME.
 */
export function themeFromColors(colorActive, colorBg) {
  const active = hex(colorActive);
  if (!active) return MAIN_THEME;
  const bg = hex(colorBg) ?? active;
  return {
    accent: toHex(active),
    accentHover: toHex(mix(active, BLACK, 0.15)),
    accentText: toHex(readableOnWhite(active)),
    onAccent: contrast(active, WHITE) >= 3 ? "#ffffff" : toHex(INK),
    accentSoft: toHex(mix(WHITE, bg, 0.12)),
    accentOnDark: toHex(mix(bg, WHITE, 0.35)),
    deep: toHex(mix(active, BLACK, 0.78)),
    screen: toHex(mix(active, BLACK, 0.45)),
  };
}

/** theme → { "--accent": "#…", … } для style={…} */
export const themeVars = (theme) =>
  Object.fromEntries(
    Object.entries(theme).map(([key, value]) => [
      `--${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
      value,
    ]),
  );
