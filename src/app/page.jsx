import { HomeSitePage, siteMetadata, siteViewport } from "@/lib/sitePage";
import { DEFAULT_LANG } from "@/i18n/config";

/* Главная на русском: / — выбор оператора */

export const generateMetadata = () => siteMetadata(null, DEFAULT_LANG);
export const generateViewport = () => siteViewport(null);

export default function Page() {
  return <HomeSitePage lang={DEFAULT_LANG} />;
}
