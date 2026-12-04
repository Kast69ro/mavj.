"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTranslation } from "react-i18next";

import { LanguageSwitcher } from "@/components/primitives";
import { SUBSCRIBE_TEL } from "@/config/quiz";
import { sitePath } from "@/i18n/config";
import logo from "@/assets/logo.png";

/** Логотип оператора (logo_url из API) или его название на цвете оператора */
export function OperatorBadge({ info, className = "" }) {
  if (info.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- логотип с API, размер заранее неизвестен
      <img src={info.logoUrl} alt={info.name} className={`h-7 w-auto max-w-[120px] object-contain ${className}`} />
    );
  }
  return (
    <span className={`rounded-full bg-[var(--accent)] text-[var(--on-accent)] text-[11px] font-bold px-2 py-0.5 ${className}`}>
      {info.name}
    </span>
  );
}

/**
 * Шапка страницы оператора. links — якоря блоков, которые есть на странице: [{ href: "#prizes", key: "prizes" }].
 * Без links (страницы «Скоро» / «Не работаем») — только логотип и языки.
 * Якоря прокручиваются плавно через CSS (scroll-behavior в globals.css).
 */
export default function Nav({ info, links = [] }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [menuOpen, setMenuOpen] = useState(false);
  const switcher = <LanguageSwitcher operator={info.code} lang={lang} label={t("lang.label")} />;

  return (
    <nav className="fixed top-0 inset-x-0 z-50 bg-white/85 backdrop-blur-xl border-b border-[var(--line)]">
      <div className="max-w-[1120px] mx-auto h-14 px-5 flex items-center justify-between gap-3">
        <Link href={sitePath(null, lang)} className="flex items-center gap-2 no-underline text-[var(--ink)] min-w-0">
          <Image src={logo} alt="" className="h-7 w-auto" priority />
          <span className="text-lg font-extrabold tracking-tight whitespace-nowrap">Mavj Quiz</span>
          <OperatorBadge info={info} className="ml-1" />
        </Link>

        {links.length > 0 ? (
          <>
            <ul className="hidden lg:flex list-none items-center gap-1 m-0 p-0">
              {links.map(({ href, key }) => (
                <li key={href}>
                  <a
                    href={href}
                    className="text-[var(--muted)] hover:text-[var(--ink)] no-underline text-sm font-semibold px-3 py-2 rounded-full hover:bg-[var(--surface)] transition-colors"
                  >
                    {t(`nav.${key}`)}
                  </a>
                </li>
              ))}
              <li className="ml-2">{switcher}</li>
              <li className="ml-1">
                <a
                  href={SUBSCRIBE_TEL}
                  className="inline-flex items-center rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-sm font-bold no-underline px-4 py-2 transition-colors"
                >
                  {t("nav.participate")}
                </a>
              </li>
            </ul>

            <div className="lg:hidden flex items-center gap-2">
              {switcher}
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex flex-col justify-center items-center w-10 h-10 gap-[5px] bg-transparent border-none cursor-pointer"
                aria-label={t("nav.menu")}
                aria-expanded={menuOpen}
              >
                <span className={`block w-5 h-0.5 bg-[var(--ink)] transition-transform ${menuOpen ? "rotate-45 translate-y-[7px]" : ""}`} />
                <span className={`block w-5 h-0.5 bg-[var(--ink)] transition-opacity ${menuOpen ? "opacity-0" : ""}`} />
                <span className={`block w-5 h-0.5 bg-[var(--ink)] transition-transform ${menuOpen ? "-rotate-45 -translate-y-[7px]" : ""}`} />
              </button>
            </div>
          </>
        ) : (
          switcher
        )}
      </div>

      {menuOpen && links.length > 0 && (
        <div className="mq-down lg:hidden border-t border-[var(--line)] bg-white px-5 pb-3">
          {links.map(({ href, key }) => (
            <a
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className="block w-full text-left py-3.5 text-base font-semibold text-[var(--ink)] no-underline border-0 border-b border-solid border-[var(--line)] last:border-b-0"
            >
              {t(`nav.${key}`)}
            </a>
          ))}
        </div>
      )}
    </nav>
  );
}
