import Link from "next/link";
import { LANGUAGES, sitePath } from "@/i18n/config";

/* Базовые элементы оформления. Без хуков — работают и в серверных, и в клиентских компонентах. */

/* Волна — фирменный мотив «Мавҷ» */
export function Wave({ fill = "#ffffff", flip = false }) {
  return (
    <svg
      viewBox="0 0 1440 60"
      preserveAspectRatio="none"
      className={`block w-full h-[40px] md:h-[60px] ${flip ? "rotate-180" : ""}`}
      aria-hidden="true"
    >
      <path d="M0 30 C 240 0 480 60 720 30 C 960 0 1200 60 1440 30 L1440 60 L0 60 Z" style={{ fill }} />
    </svg>
  );
}

export function Eyebrow({ children, dark }) {
  return (
    <p className={`text-xs font-bold tracking-[0.12em] uppercase mb-3 ${dark ? "text-[var(--accent-on-dark)]" : "text-[var(--accent-text)]"}`}>
      {children}
    </p>
  );
}

export function SectionTitle({ children, dark, className = "" }) {
  return (
    <h2
      className={`font-extrabold tracking-[-0.03em] leading-[1.1] ${dark ? "text-white" : "text-[var(--ink)]"} ${className}`}
      style={{ fontSize: "clamp(1.75rem,4vw,2.75rem)" }}
    >
      {children}
    </h2>
  );
}

/** Заголовок секции: надзаголовок + h2 (+ необязательный подзаголовок) */
export function SectionHeader({ eyebrow, title, subtitle, dark, className = "text-center mb-10 md:mb-14" }) {
  return (
    <div className={className}>
      <Eyebrow dark={dark}>{eyebrow}</Eyebrow>
      <SectionTitle dark={dark}>{title}</SectionTitle>
      {subtitle && (
        <p className={`mt-3 max-w-[520px] mx-auto leading-relaxed ${dark ? "text-white/70" : "text-[var(--muted)]"}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function PrimaryButton({ href, children, className = "" }) {
  return (
    <a
      href={href}
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] font-bold no-underline px-6 py-3.5 text-base transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${className}`}
    >
      {children}
    </a>
  );
}

/** Переключатель языка RU / TJ / EN — обычные ссылки, у каждого языка свой URL (важно для SEO).
    operator — slug или null (главная), lang — текущий язык, label — подпись для скринридеров */
export function LanguageSwitcher({ operator, lang, label, className = "" }) {
  return (
    <nav aria-label={label} className={`inline-flex rounded-full bg-[var(--surface)] p-0.5 ${className}`}>
      {LANGUAGES.map(({ code, label: short }) => (
        <Link
          key={code}
          href={sitePath(operator, code)}
          hrefLang={code}
          lang={code}
          aria-current={lang === code ? "page" : undefined}
          className={`rounded-full no-underline px-2.5 py-1 text-xs font-bold transition-colors ${
            lang === code ? "bg-white text-[var(--ink)] shadow-sm" : "text-[var(--muted)] hover:text-[var(--ink)]"
          }`}
        >
          {short}
        </Link>
      ))}
    </nav>
  );
}
