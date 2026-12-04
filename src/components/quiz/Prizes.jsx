import { Gift } from "lucide-react";

import { SectionHeader } from "@/components/primitives";
import { fmtDate } from "@/lib/operatorPublic";
import { fmt } from "@/lib/quiz";

/* Призы периода — из prizes (API), в порядке из админки. Без хуков: t передаётся снаружи.
   Нет картинки — заглушка с подарком; нет порога (min_points) — подпись не показываем. */

const imgCls = "block mx-auto transition-transform duration-500 ease-out group-hover:-translate-y-2 h-auto object-contain";
const shadow = { filter: "drop-shadow(0 24px 40px rgba(11,31,42,0.18))" };

/** Фото приза из API или заглушка того же размера. width — классы ширины (w-[200px] …) */
export function PrizeImage({ prize, width, eager = false }) {
  if (prize?.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- картинка с API, размер заранее неизвестен
      <img src={prize.imageUrl} alt={prize.title} loading={eager ? "eager" : "lazy"} className={`${imgCls} ${width}`} style={shadow} />
    );
  }
  return (
    <div
      role="img"
      aria-label={prize?.title ?? ""}
      className={`${width} aspect-square mx-auto rounded-3xl bg-white border-2 border-dashed border-[color-mix(in_srgb,var(--accent)_35%,transparent)] text-[var(--accent-text)] flex items-center justify-center transition-transform duration-500 ease-out group-hover:-translate-y-2`}
    >
      <Gift className="w-1/3 h-1/3" strokeWidth={1.5} aria-hidden="true" />
    </div>
  );
}

/* Ширина картинки в первом экране: главный приз крупнее, 2 и 3 места — по бокам */
const HERO_WIDTH = {
  single: "w-[170px] sm:w-[210px] md:w-[260px]",
  1: "w-[130px] sm:w-[160px] md:w-[200px]",
  2: "w-[70px] sm:w-[90px] md:w-[110px]",
  3: "w-[60px] sm:w-[78px] md:w-[96px]",
};

/** Правая часть первого экрана: один приз — крупно; несколько — 2, 1, 3 место; призов нет — заглушка */
export function HeroPrizes({ prizes }) {
  const shown =
    prizes.length <= 1
      ? [{ prize: prizes[0], width: HERO_WIDTH.single }]
      : [2, 1, 3]
          .map((place) => prizes.find((p) => p.place === place))
          .filter(Boolean)
          .map((prize) => ({ prize, width: HERO_WIDTH[prize.place] }));

  return (
    <div className="mq-a2 flex items-end justify-center gap-3 md:gap-6 pb-6">
      {shown.map(({ prize, width }, i) => (
        <div key={prize?.id ?? i} className="group text-center">
          <PrizeImage prize={prize} width={width} eager />
        </div>
      ))}
    </div>
  );
}

function PrizeCard({ prize, single, t }) {
  const first = prize.place === 1;
  const width = single ? "w-[200px]" : ({ 1: "w-[110px]", 2: "w-[100px]" }[prize.place] ?? "w-[90px]");
  return (
    <article
      className={`group rounded-3xl p-7 md:p-8 text-center border transition-shadow duration-300 hover:shadow-[0_16px_48px_rgba(11,31,42,0.08)] ${
        first ? "bg-[var(--accent-soft)] border-[color-mix(in_srgb,var(--accent)_20%,transparent)] md:-translate-y-3" : "bg-[var(--surface)] border-transparent"
      }`}
    >
      <p className={`inline-block text-xs font-bold tracking-[0.1em] uppercase rounded-full px-3 py-1 mb-6 ${first ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-white text-[var(--muted)]"}`}>
        {t("place", { place: prize.place })}
      </p>
      <div className={`flex items-end justify-center mb-6 ${single ? "h-[280px]" : "h-[200px]"}`}>
        <PrizeImage prize={prize} width={width} />
      </div>
      <h3 className="text-lg font-extrabold mb-1">{prize.title}</h3>
      {prize.description && <p className="text-sm text-[var(--ink)] leading-relaxed mb-1">{prize.description}</p>}
      {prize.minPoints !== null && <p className="text-sm text-[var(--muted)]">{t("prizes.from", { value: fmt(prize.minPoints) })}</p>}
    </article>
  );
}

/** Переключатель периодов (если их больше одного). current — id показанного периода */
export function PeriodSwitcher({ periods, current, onPick, loading, t }) {
  if (periods.length < 2) return null;
  return (
    <div role="radiogroup" aria-label={t("period.choose")} className="flex flex-wrap justify-center gap-2 mb-10">
      {periods.map((p) => {
        const on = p.id === current;
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={loading}
            onClick={() => !on && onPick(p.id)}
            className={`rounded-2xl border-2 px-4 py-2 text-left transition-colors cursor-pointer disabled:cursor-wait ${
              on ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--line)] bg-white hover:border-[color-mix(in_srgb,var(--accent)_45%,transparent)]"
            }`}
            style={{ fontFamily: "inherit" }}
          >
            <span className="block text-sm font-extrabold first-letter:uppercase">{p.name}</span>
            {p.start && p.end && <span className="block text-xs text-[var(--muted)] tabular-nums">{fmtDate(p.start)} – {fmtDate(p.end)}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Блок «Призы»: один приз — по центру, несколько — сеткой, нет — «призы скоро» */
export function PrizesContent({ prizes, t }) {
  const single = prizes.length === 1;
  const title =
    prizes.length === 0 ? t("prizes.empty")
      : single ? t("prizes.titleOne")
        : prizes.length === 3 ? t("prizes.title")
          : t("prizes.titleMany");

  return (
    <>
      <SectionHeader
        eyebrow={t("prizes.eyebrow")}
        title={title}
        subtitle={prizes.length === 0 ? undefined : single ? t("prizes.subtitleOne") : t("prizes.subtitle")}
      />
      {single && (
        <div className="max-w-[420px] mx-auto">
          <PrizeCard prize={prizes[0]} single t={t} />
        </div>
      )}
      {prizes.length > 1 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
          {prizes.map((prize) => <PrizeCard key={prize.id} prize={prize} t={t} />)}
        </div>
      )}
    </>
  );
}
