import {
  Smartphone,
  MessageSquareText,
  Star,
  Trophy,
  UserCheck,
  Timer,
  RotateCcw,
  Zap,
  ShieldCheck,
  LogOut,
} from "lucide-react";

/* Данные и правила викторины. Тексты — в src/i18n/locales/*.json, здесь только ключи и числа. */

/* ── EmailJS (публичные ключи — их видно в браузере, это нормально для EmailJS) ── */
export const EMAILJS_PUBLIC_KEY = "Zt-8PKYSygAWj0S3V";
export const EMAILJS_SERVICE_ID = "service_lsibncc";
export const EMAILJS_TEMPLATE_ID = "template_ptuzsdo";

/* Подписка (не правила начисления — они приходят из API) */
export const PRICE_PER_DAY = "1,60";
export const QUESTIONS_PER_DAY = 14;
export const SUBSCRIBE_TEL = "tel:*3033*1%23";

export const HOW_STEPS = [
  { Icon: Smartphone, key: "subscribe" },
  { Icon: MessageSquareText, key: "answer" },
  { Icon: Star, key: "collect" },
  { Icon: Trophy, key: "prize" },
];

export const TARIFFS = [
  { key: "basic", featured: false, price: "1,60" },
  { key: "extra", featured: true, price: "0,90" },
];

export const RULES = [
  { Icon: UserCheck, key: "oneNumber" },
  { Icon: Timer, key: "timer" },
  { Icon: RotateCcw, key: "reset" },
  { Icon: Zap, key: "jackpot" },
  { Icon: ShieldCheck, key: "antifraud" },
  { Icon: LogOut, key: "stop" },
];

export const EMPTY_CONTACT_FORM = { from_name: "", phone: "", reply_to: "", message: "" };
