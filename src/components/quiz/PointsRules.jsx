"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { FileText } from "lucide-react";

import { fmtDate, todayDushanbe } from "@/lib/operatorPublic";
import { fmt } from "@/lib/quiz";

/* «Как начисляются баллы» — всё из rules (API), цифры в коде не хранятся.

   Лестница: ступень = этап. Ширина — диапазон уже набранных баллов, высота — баллы
   за стандартный вопрос. Чем больше набрано, тем ниже ступени: так видна суть схемы.
   Ползунок «У меня N баллов» идёт по той же шкале — горит ступень, в которой вы сейчас. */

const noSubscribe = () => () => {};

/** Шкала ползунка: до начала последнего (открытого) этапа + запас под «и больше» */
function scaleOf(stages) {
  const last = stages[stages.length - 1];
  const closedEnd = Math.max(...stages.map((s) => (s.to ?? s.from) + 1), 1);
  const max = last.to == null ? Math.round(Math.max(closedEnd, last.from) * 1.25) : closedEnd;
  return { max, width: (s) => (((s.to == null ? max : s.to + 1) - s.from) / max) * 100 };
}

const stageFor = (stages, points) => stages.find((s) => points >= s.from && (s.to == null || points <= s.to)) ?? stages[stages.length - 1];

export default function PointsRules({ rules, rulesUrl, builtAt }) {
  const { t } = useTranslation();
  const ids = useId();
  const today = useSyncExternalStore(noSubscribe, todayDushanbe, () => builtAt.slice(0, 10));
  const groups = rules.groups.filter((g) => g.stages.length > 0);
  /* группа, в которую попадает подключение сегодня — выбрана по умолчанию */
  const todayIdx = groups.findIndex((g) => g.from && g.to && today >= g.from && today <= g.to);
  const [picked, setPicked] = useState(null);
  const [points, setPoints] = useState(0);
  if (groups.length === 0) return null;

  const gi = picked ?? (todayIdx >= 0 ? todayIdx : 0);
  const group = groups[gi];
  const { stages } = group;
  const scale = scaleOf(stages);
  const current = stageFor(stages, points);
  const top = Math.max(...stages.map((s) => s.standard), 1);
  const range = (s) => (s.to == null ? t("points.rangeOpen", { from: fmt(s.from) }) : t("points.range", { from: fmt(s.from), to: fmt(s.to) }));
  const groupDates = (g) => (g.from && g.to ? `${fmtDate(g.from, true)} – ${fmtDate(g.to, true)}` : t("points.group", { n: g.group }));

  return (
    <div className="rounded-3xl bg-white border border-[var(--line)] p-5 sm:p-7 md:p-9">
      {/* ── группа по дате подключения ── */}
      <fieldset className="m-0 p-0 border-0 min-w-0">
        <legend className="text-sm font-semibold text-[var(--muted)] mb-3">{t("points.joined")}</legend>
        <div className="grid gap-2 sm:flex sm:flex-wrap">
          {groups.map((g, i) => {
            const on = i === gi;
            return (
              <label
                key={g.group}
                className={`relative cursor-pointer rounded-2xl border-2 px-4 py-2.5 transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--accent)] ${
                  on ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--line)] bg-white hover:border-[color-mix(in_srgb,var(--accent)_45%,transparent)]"
                }`}
              >
                <input type="radio" name={`${ids}-group`} className="sr-only" checked={on} onChange={() => setPicked(i)} />
                <span className="block text-base font-extrabold tabular-nums leading-tight">{groupDates(g)}</span>
                <span className="block text-xs text-[var(--muted)] mt-0.5">
                  {t("points.group", { n: g.group })}
                  {i === todayIdx && <span className="text-[var(--accent-text)] font-semibold"> · {t("points.today")}</span>}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:gap-10 items-end">
        {/* ── лестница + ползунок по той же шкале ── */}
        <div>
          <div className="flex items-end gap-1 h-[190px] sm:h-[220px]" aria-hidden="true">
            {stages.map((s) => {
              const on = s === current;
              return (
                <div key={s.stage} className="h-full flex flex-col justify-end min-w-0" style={{ width: `${scale.width(s)}%` }}>
                  <div
                    className={`rounded-t-2xl px-2 pt-2.5 transition-[height,background-color] duration-300 ease-out overflow-hidden ${
                      on ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                    }`}
                    style={{ height: `${Math.max(30, (s.standard / top) * 100)}%` }}
                  >
                    <p className="text-xl sm:text-2xl font-extrabold leading-none tabular-nums">+{s.standard}</p>
                    <p className={`hidden sm:block text-xs mt-1 leading-tight tabular-nums ${on ? "opacity-85" : "text-[var(--muted)]"}`}>
                      +{s.extra} {t("points.colExtra").toLowerCase()}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* подписи границ этапов под ступенями */}
          <div className="flex gap-1 border-t-2 border-[var(--ink)] pt-2" aria-hidden="true">
            {stages.map((s) => (
              <div key={s.stage} className="min-w-0 text-[11px] sm:text-xs font-semibold text-[var(--muted)] tabular-nums truncate" style={{ width: `${scale.width(s)}%` }}>
                {s.to == null ? `${fmt(s.from)}+` : fmt(s.from)}
              </div>
            ))}
          </div>

          <label htmlFor={`${ids}-range`} className="sr-only">{t("points.mine")}</label>
          <input
            id={`${ids}-range`}
            type="range"
            min={0}
            max={scale.max}
            step={10}
            value={Math.min(points, scale.max)}
            onChange={(e) => setPoints(Number(e.target.value))}
            className="mt-4 w-full h-2 cursor-pointer accent-[var(--accent)]"
          />
        </div>

        {/* ── результат ── */}
        <div className="rounded-2xl bg-[var(--surface)] p-5 sm:p-6">
          <label htmlFor={`${ids}-points`} className="block text-sm font-semibold text-[var(--muted)] mb-2">{t("points.mine")}</label>
          <input
            id={`${ids}-points`}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={points}
            onChange={(e) => setPoints(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
            className="w-full rounded-xl border-2 border-[var(--line)] focus:border-[var(--accent)] bg-white px-4 py-2.5 text-2xl font-extrabold tabular-nums outline-none transition-colors"
          />

          <p className="mt-5 text-sm font-semibold text-[var(--accent-text)]" aria-live="polite">
            {t("points.stage", { n: current.stage, total: stages.length })} · {range(current)}
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-3 m-0">
            <div>
              <dd className="m-0 text-5xl font-extrabold tracking-[-0.04em] leading-none tabular-nums">+{current.standard}</dd>
              <dt className="mt-1.5 text-sm text-[var(--muted)] leading-snug">{t("points.standard")}</dt>
            </div>
            <div>
              <dd className="m-0 text-5xl font-extrabold tracking-[-0.04em] leading-none tabular-nums text-[var(--muted)]">+{current.extra}</dd>
              <dt className="mt-1.5 text-sm text-[var(--muted)] leading-snug">{t("points.extra")}</dt>
            </div>
          </dl>
          {rules.onlyCorrect && (
            <p className="mt-5 text-sm text-[var(--muted)] flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" aria-hidden="true" />
              {t("points.onlyCorrect")}
            </p>
          )}
        </div>
      </div>

      {/* ── таблица этапов выбранной группы ── */}
      <div className="mt-8 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{t("points.group", { n: group.group })}: {groupDates(group)}</caption>
          <thead>
            <tr className="text-left text-[var(--muted)]">
              <th className="font-semibold py-2.5 pr-4 border-b border-[var(--line)]">{t("points.colPoints")}</th>
              <th className="font-semibold py-2.5 pr-4 border-b border-[var(--line)]">{t("points.colStandard")}</th>
              <th className="font-semibold py-2.5 border-b border-[var(--line)]">{t("points.colExtra")}</th>
            </tr>
          </thead>
          <tbody>
            {stages.map((s) => {
              const on = s === current;
              return (
                <tr key={s.stage} className={on ? "bg-[var(--accent-soft)]" : undefined} aria-current={on ? "true" : undefined}>
                  <td className="py-2.5 pr-4 pl-2 border-b border-[var(--line)] tabular-nums font-semibold rounded-l-lg">{range(s)}</td>
                  <td className="py-2.5 pr-4 border-b border-[var(--line)] tabular-nums">{s.standard}</td>
                  <td className="py-2.5 border-b border-[var(--line)] tabular-nums rounded-r-lg">{s.extra}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="text-sm text-[var(--muted)] leading-relaxed max-w-[640px]">
          {rules.note && <p className="m-0">{rules.note}</p>}
          <p className="m-0 mt-1">{t("points.footnote")}</p>
        </div>
        {rulesUrl && (
          <a
            href={rulesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-sm font-bold no-underline px-5 py-3 transition-colors"
          >
            <FileText size={18} /> {t("rules.regulationButton")}
          </a>
        )}
      </div>
    </div>
  );
}
