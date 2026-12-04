import { API_ORIGIN, apiAsset } from "@/config/site";

/* ─────────────────────────────────────────
   ДАННЫЕ ОПЕРАТОРА — один публичный адрес, без входа:

   GET https://mavj.tj/api/public/operators/{код}[?period_id=<id>]
   → { status, operator, period, periods, prizes, rules, top, winners, past_winners }

   status       active → полная страница, coming_soon → «Скоро», остальное → «Не работаем»
   operator     code, name, logo_url, rules_url, color_active, color_bg
   period       текущий (или выбранный ?period_id) период: id, name, start_date, end_date
   periods      опубликованные периоды, новые сверху — переключатель периодов
   prizes       id, title, description, image_url, min_points — в порядке из админки
   rules        правила начисления: groups → stages (см. PointsRules)
   top          до 10 строк: place, phone, points — на сайте не показываем (лидеров убрали)
   winners      победители периода: phone, name, place, photo_url, prize
   past_winners до 3 прошлых периодов: period + его winners
   Неизвестный код → 404.

   Запрашивается при сборке (данные сразу в HTML) и в браузере — при открытии и смене периода.
───────────────────────────────────────── */
export const operatorUrl = (code, periodId) =>
  `${API_ORIGIN}/api/public/operators/${encodeURIComponent(code)}${periodId ? `?period_id=${encodeURIComponent(periodId)}` : ""}`;

/**
 * → { ok: true, data } | { ok: false, notFound, error }.
 * build — запрос при сборке (кешируется); иначе из браузера, всегда свежий.
 */
export async function fetchOperator(code, { periodId, signal, build = false } = {}) {
  try {
    const res = await fetch(operatorUrl(code, periodId), {
      headers: { accept: "application/json" },
      signal,
      cache: build ? "force-cache" : "no-store",
    });
    if (res.status === 404) return { ok: false, notFound: true };
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { ok: true, data: await res.json() };
  } catch (err) {
    if (err.name === "AbortError") throw err;
    if (build) console.warn(`[operator ${code}] ${operatorUrl(code, periodId)}: ${err.message}`);
    return { ok: false, error: err.message };
  }
}

/* ── нормализация: чего нет в ответе — null или [] ── */

const list = (v) => (Array.isArray(v) ? v : []);
const num = (v) => (typeof v === "number" ? v : null);

/** Что рисовать: active / coming_soon / off (любой другой статус) */
export const pageKind = (data) => {
  const s = data?.status ?? data?.operator?.status;
  return s === "active" ? "active" : s === "coming_soon" ? "soon" : "off";
};

export function normalizeOperatorInfo(data, code) {
  const op = data?.operator ?? {};
  return {
    code: op.code ?? code,
    name: op.name ?? code,
    logoUrl: apiAsset(op.logo_url),
    rulesUrl: apiAsset(op.rules_url),
    colorActive: op.color_active ?? null,
    colorBg: op.color_bg ?? null,
    kind: pageKind(data),
  };
}

const period = (p) => (p && p.id != null ? { id: p.id, name: p.name ?? "", start: p.start_date ?? null, end: p.end_date ?? null } : null);

/** Призы: порядок = место (как в админке). Нет картинки — imageUrl null, нет порога — minPoints null */
export const normalizePrizes = (data) =>
  list(data?.prizes)
    .filter((p) => p && p.title)
    .map((p, i) => ({
      id: p.id ?? i,
      place: i + 1,
      title: p.title,
      description: p.description || null,
      imageUrl: apiAsset(p.image_url),
      minPoints: num(p.min_points),
    }));

const winner = (w, i) => ({
  key: `${w.place ?? ""}-${w.phone ?? i}`,
  place: num(w.place),
  name: w.name || null,
  phone: w.phone || "",
  photoUrl: apiAsset(w.photo_url),
  prize: typeof w.prize === "string" ? w.prize : w.prize?.title ?? null,
});

/** Правила начисления: группы по дате подключения → этапы по уже набранным баллам */
function normalizeRules(r) {
  if (!r || !Array.isArray(r.groups) || r.groups.length === 0) return null;
  return {
    onlyCorrect: Boolean(r.only_correct_answers),
    note: r.note || null,
    groups: r.groups.map((g, gi) => ({
      group: g.group ?? gi + 1,
      from: g.joined_from ?? null,
      to: g.joined_to ?? null,
      stages: list(g.stages).map((s, si) => ({
        stage: s.stage ?? si + 1,
        from: num(s.points_from) ?? 0,
        to: num(s.points_to),
        standard: num(s.standard) ?? 0,
        extra: num(s.extra) ?? 0,
      })),
    })),
  };
}

/** Весь ответ → данные для страницы */
export function normalizeOperatorPage(data, code) {
  return {
    info: normalizeOperatorInfo(data, code),
    period: period(data?.period),
    periods: list(data?.periods).map(period).filter(Boolean),
    prizes: normalizePrizes(data),
    rules: normalizeRules(data?.rules),
    winners: list(data?.winners).map(winner),
    pastWinners: list(data?.past_winners)
      .map((pw) => ({ period: period(pw.period), winners: list(pw.winners).map(winner) }))
      .filter((pw) => pw.winners.length > 0),
  };
}

/* ── даты ── */

/** "2026-12-01" → "01.12.2026" (short — без года) */
export function fmtDate(iso, short = false) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!m) return "";
  return short ? `${m[3]}.${m[2]}` : `${m[3]}.${m[2]}.${m[1]}`;
}

/** Сегодня в Душанбе (UTC+5), "YYYY-MM-DD" — чтобы сравнивать с датами из API */
export function todayDushanbe() {
  return new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
}
