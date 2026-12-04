import { SitePage, HomeSitePage, siteMetadata, siteViewport, resolveSlug, FIRST_SEGMENTS } from "@/lib/sitePage";

/* /tcell/ — оператор на русском; /tg/, /en/ — главная на другом языке.
   Коды операторов — src/config/operators.js; неизвестный адрес (/xyz/) → 404 */

export const dynamicParams = false;

export function generateStaticParams() {
  return FIRST_SEGMENTS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { operator, lang } = resolveSlug((await params).slug);
  return siteMetadata(operator, lang);
}

export async function generateViewport({ params }) {
  const { operator } = resolveSlug((await params).slug);
  return siteViewport(operator);
}

export default async function Page({ params }) {
  const { operator, lang } = resolveSlug((await params).slug);
  return operator ? <SitePage operator={operator} lang={lang} /> : <HomeSitePage lang={lang} />;
}
