"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Clock, CircleSlash } from "lucide-react";

import { Wave, PrimaryButton, SectionHeader } from "@/components/primitives";
import { SUBSCRIBE_TEL, PRICE_PER_DAY, QUESTIONS_PER_DAY } from "@/config/quiz";
import { themeFromColors, themeVars } from "@/config/operators";
import { sitePath } from "@/i18n/config";
import { fetchOperator, fmtDate, normalizeOperatorPage } from "@/lib/operatorPublic";

import Nav from "./Nav";
import PointsRules from "./PointsRules";
import { HeroPrizes, PeriodSwitcher, PrizesContent } from "./Prizes";
import { WinnersContent } from "./Results";


/**
 * Страница оператора. Данные — из GET /api/public/operators/{код}:
 *   initial — ответ на момент сборки (сразу в HTML), в браузере запрашивается заново.
 * Что рисовать, решает status: active → полная страница, coming_soon → «Скоро», остальное → «Не работаем».
 * slots — блоки без данных API, готовые с сервера (StaticSections.jsx).
 */
export default function OperatorView({ code, initial, slots, builtAt }) {
  const { t } = useTranslation();
  const [state, setState] = useState({ data: initial, error: false, notFound: false, loading: false });
  const [periodId, setPeriodId] = useState(null); // null — текущий период

  /* свежие данные: при открытии страницы и при смене периода */
  useEffect(() => {
    const controller = new AbortController();
    const load = () =>
      fetchOperator(code, { periodId, signal: controller.signal })
        .then((r) => {
          if (r.ok) setState({ data: r.data, error: false, notFound: false, loading: false });
          else setState((s) => ({ ...s, error: !s.data, notFound: Boolean(r.notFound), loading: false }));
        })
        .catch((err) => { if (err.name !== "AbortError") setState((s) => ({ ...s, loading: false })); });
    load();
    return () => controller.abort();
  }, [code, periodId]);

  const page = useMemo(() => (state.data ? normalizeOperatorPage(state.data, code) : null), [state.data, code]);
  const theme = themeFromColors(page?.info.colorActive, page?.info.colorBg);
  const rootStyle = themeVars(theme);

  if (state.notFound) return <StatusScreen style={rootStyle} info={{ code, name: code }} kind="off" t={t} />;
  if (!page) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[var(--surface)] text-[var(--muted)] px-5 text-center" style={rootStyle}>
        {state.error ? t("status.error") : <span className="w-8 h-8 rounded-full border-4 border-[var(--line)] border-t-[var(--accent)] animate-spin" aria-label="…" />}
      </div>
    );
  }
  if (page.info.kind !== "active") return <StatusScreen style={rootStyle} info={page.info} kind={page.info.kind} t={t} />;

  /* выбор периода: показываем загрузку, пока не придут его данные */
  const pickPeriod = (id) => {
    setState((s) => ({ ...s, loading: true }));
    setPeriodId(id);
  };
  return <FullPage page={page} slots={slots} builtAt={builtAt} loading={state.loading} onPeriod={pickPeriod} style={rootStyle} t={t} />;
}

/* ── «Скоро» и «Не работаем»: логотип, название, цвета оператора ── */
function StatusScreen({ info, kind, style, t }) {
  const { i18n } = useTranslation();
  const soon = kind === "soon";
  const Icon = soon ? Clock : CircleSlash;
  return (
    <div className="min-h-dvh flex flex-col bg-[var(--surface)] text-[var(--ink)] antialiased" style={style}>
      <Nav info={info} />
      <main className="flex-1 flex items-center justify-center px-5 pt-24 pb-16">
        <div className="max-w-[520px] w-full text-center">
          <div className="mx-auto mb-8 w-28 h-28 rounded-[2rem] bg-white border border-[var(--line)] flex items-center justify-center p-4">
            {info.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- логотип с API
              <img src={info.logoUrl} alt={info.name} className="max-w-full max-h-full object-contain" />
            ) : (
              <span className="text-5xl font-extrabold text-[var(--accent-text)]">{info.name.charAt(0)}</span>
            )}
          </div>
          <p className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-bold mb-5 ${soon ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-white border border-[var(--line)] text-[var(--muted)]"}`}>
            <Icon size={16} aria-hidden="true" /> {info.name}
          </p>
          <h1 className="font-extrabold tracking-[-0.03em] leading-[1.08] mb-4" style={{ fontSize: "clamp(2rem,5vw,3rem)" }}>
            {t(soon ? "status.soonTitle" : "status.offTitle")}
          </h1>
          <p className="text-[var(--muted)] leading-relaxed mb-8">{t(soon ? "status.soonText" : "status.offText", { operator: info.name })}</p>
          <Link
            href={sitePath(null, i18n.language)}
            className="inline-flex items-center justify-center rounded-full border-2 border-[rgba(11,31,42,0.15)] hover:border-[var(--accent)] text-[var(--ink)] font-bold no-underline px-6 py-3 transition-colors"
          >
            {t("status.back")}
          </Link>
        </div>
      </main>
    </div>
  );
}

/* ── полная страница (status: active) ── */
function FullPage({ page, slots, builtAt, loading, onPeriod, style, t }) {
  const { info, period, periods, prizes, rules, winners, pastWinners } = page;
  const hasWinners = winners.length > 0 || pastWinners.length > 0;
  const maxPerQuestion = rules ? Math.max(...rules.groups.flatMap((g) => g.stages.map((s) => s.standard))) : null;

  /* блоки между призами и тарифами: фон чередуется белый / серый — считаем по порядку */
  const blocks = [
    { id: "prizes", nav: "prizes" },
    rules && { id: "points", nav: "points" },
    hasWinners && { id: "winners", nav: "winners" },
    { id: "how", nav: "how" },
  ].filter(Boolean);
  const bgOf = (i) => (i % 2 ? "bg-[var(--surface)]" : "bg-white");
  const lastBg = blocks.length % 2 ? "#ffffff" : "var(--surface)";
  const links = [...blocks.map((b) => ({ href: `#${b.id}`, key: b.nav })), { href: "#tariff", key: "tariff" }];

  const content = {
    prizes: (
      <>
        <PeriodSwitcher periods={periods} current={period?.id} onPick={(id) => onPeriod(id === periods[0]?.id ? null : id)} loading={loading} t={t} />
        <div className={loading ? "opacity-50 transition-opacity" : "transition-opacity"}>
          <PrizesContent prizes={prizes} t={t} />
        </div>
      </>
    ),
    points: rules && (
      <div className="max-w-[1120px] mx-auto">
        <SectionHeader eyebrow={t("points.eyebrow")} title={t("points.title")} subtitle={t("points.subtitle")} />
        <PointsRules rules={rules} rulesUrl={info.rulesUrl} builtAt={builtAt} />
      </div>
    ),
    winners: <WinnersContent winners={winners} pastWinners={pastWinners} t={t} />,
    how: slots.how,
  };

  return (
    <div className="bg-white text-[var(--ink)] overflow-x-hidden antialiased" style={style}>
      <Nav info={info} links={links} />

      {/* ── первый экран: период + призы ── */}
      <section id="hero" className="bg-[var(--surface)] pt-32 md:pt-40">
        <div className="max-w-[1120px] mx-auto px-5 grid md:grid-cols-[1.1fr_1fr] gap-10 md:gap-6 items-center">
          <div className="text-center md:text-left">
            {period?.start && period?.end && (
              <p className="mq-a0 inline-flex items-center gap-2 rounded-full bg-white border border-[var(--line)] px-3 py-1.5 text-sm font-bold mb-6 tabular-nums">
                <span className="w-2 h-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                {t("period.label", { from: fmtDate(period.start), to: fmtDate(period.end) })}
              </p>
            )}
            <h1 className="mq-a1 font-extrabold tracking-[-0.04em] leading-[1.02] mb-5" style={{ fontSize: "clamp(2.6rem,6.5vw,4.75rem)" }}>
              {t("hero.title1")}
              <br />
              <span className="text-[var(--accent-text)]">{t("hero.title2")}</span>
            </h1>
            <p className="mq-a2 text-[var(--muted)] max-w-[480px] mx-auto md:mx-0 mb-8 leading-relaxed" style={{ fontSize: "clamp(1rem,2vw,1.2rem)" }}>
              {t("hero.subtitle")}
            </p>
            <div className="mq-a3 flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
              <PrimaryButton href={SUBSCRIBE_TEL}>{t("hero.cta")}</PrimaryButton>
            </div>
          </div>
          <HeroPrizes prizes={prizes} />
        </div>
        <Wave fill="#ffffff" />
      </section>

      {/* ── коротко о подписке ── */}
      <div className="max-w-[880px] mx-auto px-5 -mt-2">
        <div className={`grid ${maxPerQuestion ? "grid-cols-3" : "grid-cols-2"} rounded-2xl border border-[var(--line)] bg-white`}>
          {[
            { key: "perDay", value: PRICE_PER_DAY, currency: true },
            { key: "questions", value: String(QUESTIONS_PER_DAY) },
            maxPerQuestion && { key: "maxPoints", value: String(maxPerQuestion) },
          ].filter(Boolean).map(({ key, value, currency }, i, arr) => (
            <div key={key} className={`py-5 md:py-7 px-2 text-center ${i < arr.length - 1 ? "border-r border-[var(--line)]" : ""}`}>
              <p className="text-2xl md:text-4xl font-extrabold tracking-[-0.03em] leading-none">
                {value}
                {currency && <span className="text-base md:text-lg font-bold text-[var(--muted)] ml-1">{t("stats.currency")}</span>}
              </p>
              <p className="text-xs md:text-sm text-[var(--muted)] mt-2 leading-snug">{t(`stats.${key}`)}</p>
            </div>
          ))}
        </div>
      </div>

      {blocks.map((b, i) => (
        <section key={b.id} id={b.id} className={`${bgOf(i)} py-16 md:py-24 px-5`}>
          {b.id === "prizes" ? <div className="max-w-[1120px] mx-auto">{content.prizes}</div> : content[b.id]}
        </section>
      ))}

      <section id="tariff" className="bg-[var(--deep)] text-white">
        <Wave fill={lastBg} flip />
        {slots.tariffs}
        <Wave fill="#ffffff" />
      </section>

      <section id="rules" className="py-16 md:py-24 px-5">
        <div className="max-w-[1120px] mx-auto">{slots.rules}</div>
      </section>

      <section id="contact" className="bg-[var(--deep)] text-white">
        <Wave fill="#ffffff" flip />
        {slots.contact}
      </section>

      {/* ── кнопка участия внизу экрана (телефон) ── */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 p-3 bg-white/90 backdrop-blur-xl border-t border-[var(--line)]">
        <PrimaryButton href={SUBSCRIBE_TEL} className="w-full">{t("sticky")}</PrimaryButton>
      </div>
    </div>
  );
}

