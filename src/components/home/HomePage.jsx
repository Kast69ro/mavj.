import Image from "next/image";
import Link from "next/link";

import { LanguageSwitcher, Wave } from "@/components/primitives";
import CurrentYear from "@/components/CurrentYear";
import { MAIN_THEME, themeVars } from "@/config/operators";
import { sitePath } from "@/i18n/config";
import { getT } from "@/i18n/server";
import logo from "@/assets/logo.png";

import OperatorCards from "./OperatorCards";

/**
 * Главная: выбор оператора. Серверный компонент — клиентские только карточки (OperatorCards),
 * потому что они обновляют список из API в браузере.
 */
export default function HomePage({ lang, initialOperators, builtAt }) {
  const t = getT(lang);

  return (
    <div
      className="min-h-dvh flex flex-col bg-[var(--surface)] text-[var(--ink)] overflow-x-hidden antialiased"
      style={themeVars(MAIN_THEME)}
    >
      {/* ── NAV ── */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/85 backdrop-blur-xl border-b border-[var(--line)]">
        <div className="max-w-[1120px] mx-auto h-14 px-5 flex items-center justify-between">
          <Link href={sitePath(null, lang)} className="flex items-center gap-2 no-underline text-[var(--ink)]">
            <Image src={logo} alt="" className="h-7 w-auto" priority />
            <span className="text-lg font-extrabold tracking-tight">Mavj Quiz</span>
          </Link>
          <LanguageSwitcher operator={null} lang={lang} label={t("lang.label")} />
        </div>
      </nav>

      {/* ── HERO + КАРТОЧКИ ── */}
      <main className="flex-1 pt-32 md:pt-40 pb-16 md:pb-24 px-5">
        <div className="max-w-[1120px] mx-auto">
          <div className="text-center max-w-[640px] mx-auto mb-10 md:mb-14">
            <span className="mq-a0 inline-flex items-center gap-2 rounded-full bg-white border border-[var(--line)] px-3 py-1.5 text-xs font-bold text-[var(--muted)] mb-6">
              <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
              {t("hero.badge")}
            </span>
            <h1
              className="mq-a1 font-extrabold tracking-[-0.04em] leading-[1.05] mb-4"
              style={{ fontSize: "clamp(2.2rem,5.5vw,3.75rem)" }}
            >
              {t("home.title")}
            </h1>
            <p className="mq-a2 text-[var(--muted)] leading-relaxed" style={{ fontSize: "clamp(1rem,2vw,1.15rem)" }}>
              {t("home.subtitle")}
            </p>
          </div>

          <OperatorCards initialOperators={initialOperators} />
        </div>
      </main>

      {/* ── FOOTER ── */}
      <footer className="bg-[var(--deep)] text-white/60 text-sm">
        <Wave fill="var(--surface)" flip />
        <div className="max-w-[1120px] mx-auto px-5 pb-6 text-center">
          © <CurrentYear builtYear={new Date(builtAt).getFullYear()} /> Mavj Quiz · {t("footer.country")}
        </div>
      </footer>
    </div>
  );
}
