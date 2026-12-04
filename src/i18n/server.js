import { createI18n } from "./config";
import { MESSAGES } from "./messages";

/* Переводы для серверных компонентов (хуки там недоступны).
   В клиентских компонентах — useTranslation() внутри I18nProvider. */
const instances = {};

/** t() для языка: getT("tg")("hero.title1") */
export const getT = (lang) => (instances[lang] ??= createI18n(lang, MESSAGES[lang])).t;
