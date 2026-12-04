import { getT } from "@/i18n/server";

import OperatorView from "./OperatorView";
import { HowContent, TariffsContent, RulesContent, ContactContent } from "./StaticSections";

/**
 * Страница оператора /<код>/.
 * Блоки без данных API («Участие», «Тарифы», «Правила», «Связь») — готовый HTML с сервера,
 * всё остальное (статус, цвета, период, призы, баллы, лидеры, победители) — OperatorView из API.
 * initial — ответ GET /api/public/operators/{код} на момент сборки (null, если API не ответил).
 */
export default function QuizPage({ code, lang, initial, builtAt }) {
  const t = getT(lang);
  const slots = {
    how: <HowContent t={t} />,
    tariffs: <TariffsContent t={t} />,
    rules: <RulesContent t={t} />,
    contact: <ContactContent t={t} builtYear={new Date(builtAt).getFullYear()} />,
  };
  return <OperatorView code={code} initial={initial} slots={slots} builtAt={builtAt} />;
}
