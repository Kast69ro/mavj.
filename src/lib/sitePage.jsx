import QuizPage from "@/components/quiz/QuizPage";
import HomePage from "@/components/home/HomePage";
import I18nProvider from "@/i18n/I18nProvider";
import { LANGUAGES, DEFAULT_LANG, EXTRA_LANGS, createI18n, sitePath } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";
import { OPERATOR_CODES, MAIN_THEME } from "@/config/operators";
import { absoluteUrl } from "@/config/site";
import { fetchOperator, normalizeOperatorInfo } from "@/lib/operatorPublic";

/* Общая логика всех страниц:
     /            /tg/          /en/           — главная: выбор оператора (operator = null)
     /tcell/      /tcell/tg/    /tcell/en/     — страница оператора (данные — из API)     */

/** Первый сегмент URL: оператор (/tcell/) или язык главной (/tg/) */
export function resolveSlug(slug) {
  return OPERATOR_CODES.includes(slug) ? { operator: slug, lang: DEFAULT_LANG } : { operator: null, lang: slug };
}

/** Все значения первого сегмента — для generateStaticParams */
export const FIRST_SEGMENTS = [...OPERATOR_CODES, ...EXTRA_LANGS];

/** Ответ API при сборке (запросы кешируются — на страницу, метаданные и цвет один запрос) */
async function buildData(code) {
  const r = await fetchOperator(code, { build: true });
  return r.ok ? r.data : null;
}

/** title, description, canonical, hreflang и Open Graph. Название оператора — из API */
export async function siteMetadata(operator, lang) {
  const info = operator ? normalizeOperatorInfo(await buildData(operator), operator) : null;
  const { t } = createI18n(lang, MESSAGES[lang]);
  const title = info ? t("meta.title", { operator: info.name }) : t("meta.mainTitle");
  const description = info ? t("meta.description", { operator: info.name }) : t("meta.mainDescription");
  const url = absoluteUrl(sitePath(operator, lang));

  return {
    title,
    description,
    /* «Скоро» и «Не работаем» в поиск не отдаём */
    ...(info && info.kind !== "active" ? { robots: { index: false, follow: true } } : {}),
    alternates: {
      canonical: url,
      languages: {
        ...Object.fromEntries(LANGUAGES.map(({ code }) => [code, absoluteUrl(sitePath(operator, code))])),
        "x-default": absoluteUrl(sitePath(operator, DEFAULT_LANG)),
      },
    },
    openGraph: {
      type: "website",
      siteName: "Mavj Quiz",
      title,
      description,
      url,
      locale: LANGUAGES.find((l) => l.code === lang).ogLocale,
    },
  };
}

/** Цвет браузера на телефоне — color_active оператора */
export async function siteViewport(operator) {
  const info = operator ? normalizeOperatorInfo(await buildData(operator), operator) : null;
  return { themeColor: info?.colorActive ?? MAIN_THEME.accent };
}

/** Структурированные данные: название сайта и варианты написания — для поиска по «Мавч», «Мавҷ», «Mavj» */
function siteJsonLd(lang) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Mavj Quiz",
    alternateName: ["Мавч", "Мавҷ", "Mavj", "Мавч Quiz"],
    url: absoluteUrl(sitePath(null, lang)),
    inLanguage: lang,
  };
}

function Page({ lang, children }) {
  return (
    <I18nProvider lang={lang} messages={MESSAGES[lang]}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd(lang)) }} />
      {children}
    </I18nProvider>
  );
}

/** Главная: плитки всех операторов, данные каждого — из API при сборке (в браузере обновляются) */
export async function HomeSitePage({ lang }) {
  const operators = await Promise.all(OPERATOR_CODES.map(async (code) => normalizeOperatorInfo(await buildData(code), code)));
  return (
    <Page lang={lang}>
      <HomePage lang={lang} initialOperators={operators} builtAt={new Date().toISOString()} />
    </Page>
  );
}

/** Страница оператора: ответ API на момент сборки → сразу в HTML, в браузере запрашивается заново */
export async function SitePage({ operator, lang }) {
  const initial = await buildData(operator);
  return (
    <Page lang={lang}>
      <QuizPage code={operator} lang={lang} initial={initial} builtAt={new Date().toISOString()} />
    </Page>
  );
}
