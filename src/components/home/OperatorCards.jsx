"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { ArrowRight, Clock, CircleSlash } from "lucide-react";

import { OPERATOR_CODES } from "@/config/operators";
import { sitePath } from "@/i18n/config";
import { fetchOperator, normalizeOperatorInfo } from "@/lib/operatorPublic";

/**
 * Плитки всех операторов. Коды — из сайта, название, логотип, цвет и статус — из API:
 * initialOperators — на момент сборки (сразу в HTML), в браузере запрашиваются заново,
 * поэтому смена статуса в админке видна без пересборки.
 * Каждая плитка ведёт на страницу оператора: там «полная», «Скоро» или «Не работаем» — по статусу.
 */
export default function OperatorCards({ initialOperators }) {
  const { i18n } = useTranslation();
  const [operators, setOperators] = useState(initialOperators);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all(
      OPERATOR_CODES.map((code) =>
        fetchOperator(code, { signal: controller.signal }).then((r) => (r.ok ? normalizeOperatorInfo(r.data, code) : null)),
      ),
    )
      .then((fresh) => setOperators((prev) => fresh.map((op, i) => op ?? prev[i])))
      .catch((err) => { if (err.name !== "AbortError") console.error(err); });
    return () => controller.abort();
  }, []);

  return (
    <ul className="mq-a3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5 list-none m-0 p-0 max-w-[960px] mx-auto">
      {operators.map((op) => (
        <li key={op.code}>
          <OperatorCard op={op} lang={i18n.language} />
        </li>
      ))}
    </ul>
  );
}

/** Логотип из API или первая буква названия на цвете оператора */
function OperatorLogo({ op }) {
  if (op.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- картинка с API, размер заранее неизвестен
      <img src={op.logoUrl} alt="" loading="lazy" className="w-full h-full object-contain" />
    );
  }
  return (
    <span className="w-full h-full rounded-xl bg-[var(--op)] text-white text-2xl font-extrabold flex items-center justify-center">
      {op.name.charAt(0)}
    </span>
  );
}

function OperatorCard({ op, lang }) {
  const { t } = useTranslation();
  const active = op.kind === "active";
  const status = {
    active: (
      <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--op)]">
        {t("home.open")}
        <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
      </span>
    ),
    soon: (
      <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--op)]">
        <Clock size={15} /> {t("home.soon")}
      </span>
    ),
    off: (
      <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--muted)]">
        <CircleSlash size={15} /> {t("home.off")}
      </span>
    ),
  }[op.kind];

  return (
    <Link
      href={sitePath(op.code, lang)}
      className={`group relative overflow-hidden flex items-center gap-4 rounded-3xl bg-white border border-[var(--line)] p-6 pt-7 no-underline text-[var(--ink)] hover:border-[var(--op)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--op)] transition-all duration-200 ${
        active ? "hover:-translate-y-1 hover:shadow-[0_16px_48px_rgba(11,31,42,0.1)]" : "opacity-75 hover:opacity-100"
      }`}
      style={{ "--op": op.colorActive ?? "#4f626c" }}
    >
      <span className={`absolute inset-x-0 top-0 h-1.5 bg-[var(--op)] ${op.kind === "off" ? "opacity-40" : ""}`} aria-hidden="true" />
      <span className="w-16 h-16 shrink-0 rounded-2xl bg-white border border-[var(--line)] p-2 flex items-center justify-center overflow-hidden">
        <OperatorLogo op={op} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-lg font-extrabold tracking-tight truncate">{op.name}</span>
        {status}
      </span>
    </Link>
  );
}
