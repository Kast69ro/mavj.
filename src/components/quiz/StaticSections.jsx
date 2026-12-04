import { Check, MapPin, Phone, Mail } from "lucide-react";

import { SectionHeader } from "@/components/primitives";
import CurrentYear from "@/components/CurrentYear";
import ContactForm from "./ContactForm";
import { QUESTIONS_PER_DAY, HOW_STEPS, TARIFFS, RULES } from "@/config/quiz";

/* Части страницы оператора, которые не зависят от данных API: готовый HTML с сервера.
   Фон, id и волны вокруг них задаёт OperatorView — он знает, какие блоки стоят рядом. */

export function HowContent({ t }) {
  return (
    <div className="max-w-[1120px] mx-auto">
      <SectionHeader eyebrow={t("how.eyebrow")} title={t("how.title")} />
      <ol className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 list-none m-0 p-0">
        {HOW_STEPS.map(({ Icon, key }, i) => (
          <li key={key} className="relative bg-white rounded-2xl p-6 border border-[var(--line)]">
            <div className="flex items-center justify-between mb-5">
              <span className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center">
                <Icon size={22} strokeWidth={2} />
              </span>
              <span className="text-4xl font-extrabold text-[rgba(11,31,42,0.1)] leading-none">{i + 1}</span>
            </div>
            <h3 className="text-base font-extrabold mb-1.5">{t(`how.steps.${key}.title`)}</h3>
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              {t(`how.steps.${key}.desc`, { questions: QUESTIONS_PER_DAY })}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function TariffsContent({ t }) {
  return (
    <div className="py-16 md:py-20 px-5 max-w-[1120px] mx-auto">
      <SectionHeader dark eyebrow={t("tariffs.eyebrow")} title={t("tariffs.title")} subtitle={t("tariffs.subtitle")} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-[760px] mx-auto">
        {TARIFFS.map((tariff) => (
          <div
            key={tariff.key}
            className={`rounded-3xl p-7 md:p-8 ${tariff.featured ? "bg-white/[0.06] border border-[color-mix(in_srgb,var(--accent-on-dark)_40%,transparent)]" : "bg-white text-[var(--ink)]"}`}
          >
            <p className={`text-xs font-bold tracking-[0.1em] uppercase mb-4 ${tariff.featured ? "text-[var(--accent-on-dark)]" : "text-[var(--muted)]"}`}>
              {t(`tariffs.${tariff.key}.tag`)}
            </p>
            <p className="text-5xl font-extrabold tracking-[-0.04em] leading-none">{tariff.price}</p>
            <p className={`text-sm mt-1.5 mb-6 ${tariff.featured ? "text-white/70" : "text-[var(--muted)]"}`}>{t(`tariffs.${tariff.key}.per`)}</p>
            <ul className="list-none m-0 p-0 flex flex-col gap-3">
              {t(`tariffs.${tariff.key}.items`, { returnObjects: true }).map((item) => (
                <li key={item} className={`flex gap-2.5 text-sm ${tariff.featured ? "text-white/85" : "text-[var(--ink)]"}`}>
                  <Check size={18} className={`shrink-0 ${tariff.featured ? "text-[var(--accent-on-dark)]" : "text-[var(--accent-text)]"}`} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RulesContent({ t }) {
  return (
    <>
      <SectionHeader eyebrow={t("rules.eyebrow")} title={t("rules.title")} />
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 max-w-[960px] mx-auto">
        {RULES.map(({ Icon, key }) => (
          <div key={key} className="flex gap-4">
            <span className="w-10 h-10 shrink-0 rounded-xl bg-[var(--surface)] text-[var(--accent-text)] flex items-center justify-center">
              <Icon size={20} />
            </span>
            <div>
              <h3 className="text-base font-extrabold mb-1">{t(`rules.items.${key}.title`)}</h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">{t(`rules.items.${key}.desc`)}</p>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/** Связь + подвал. builtYear — год сборки (в браузере заменяется на текущий) */
export function ContactContent({ t, builtYear }) {
  return (
    <>
      <div className="py-16 md:py-20 px-5 max-w-[1120px] mx-auto grid md:grid-cols-[1fr_1.2fr] gap-10 md:gap-16">
        <div>
          <SectionHeader dark eyebrow={t("contact.eyebrow")} title={t("contact.title")} className="mb-4" />
          <p className="text-white/70 leading-relaxed mb-8 max-w-[400px]">{t("contact.text")}</p>
          <ul className="list-none m-0 p-0 flex flex-col gap-4">
            <li className="flex items-center gap-3 text-white/85">
              <MapPin size={18} className="text-[var(--accent-on-dark)] shrink-0" /> {t("contact.address")}
            </li>
            <li>
              <a href="tel:+992115553033" className="flex items-center gap-3 text-white/85 hover:text-white no-underline">
                <Phone size={18} className="text-[var(--accent-on-dark)] shrink-0" /> 3033
              </a>
            </li>
            <li>
              <a href="mailto:mavjivase@gmail.com" className="flex items-center gap-3 text-white/85 hover:text-white no-underline">
                <Mail size={18} className="text-[var(--accent-on-dark)] shrink-0" /> mavjivase@gmail.com
              </a>
            </li>
          </ul>
        </div>
        <div className="rounded-3xl bg-white/[0.05] border border-white/10 p-6 md:p-8">
          <ContactForm />
        </div>
      </div>

      <footer className="border-t border-white/10 px-5 py-6 pb-24 md:pb-6">
        <div className="max-w-[1120px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-white/60">
          <span>© <CurrentYear builtYear={builtYear} /> Mavj Quiz · {t("footer.country")}</span>
          <a href="#contact" className="text-white/60 hover:text-white no-underline">{t("footer.feedback")}</a>
        </div>
      </footer>
    </>
  );
}
