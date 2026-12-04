import TcellAdmin from "@/components/admin/tcell/TcellAdmin";
import ZetAdmin from "@/components/admin/zet/ZetAdmin";
import tcellFavicon from "@/assets/admin/tcell-favicon.png";

/* /tcell/admin/, /zet/admin/ — кабинеты операторов (вход, абоненты, подключение/отключение).
   Страница собирается статически, вся работа — в браузере через /api/tcell-admin. */

const ADMINS = {
  tcell: { Admin: TcellAdmin, metadata: { title: "Tcell | Mavj", icons: { icon: tcellFavicon.src } } },
  zet: { Admin: ZetAdmin, metadata: { title: "Mavj · ZET · Кабинет" } },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(ADMINS).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return { ...ADMINS[slug].metadata, robots: { index: false, follow: false } };
}

export default async function Page({ params }) {
  const { slug } = await params;
  const { Admin } = ADMINS[slug];
  return <Admin />;
}
