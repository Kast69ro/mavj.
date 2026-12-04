export const fmt = (n) => n.toLocaleString("ru-RU");

/** Валидация формы связи → { поле: true } для полей с ошибкой (пустой, если всё ок).
    Текст ошибки — t(`contact.errors.${поле}`) */
export const validateContact = (form) => {
  const errs = {};
  if (!form.from_name.trim()) errs.from_name = true;
  if (form.phone.replace(/\D/g, "").length < 9) errs.phone = true;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.reply_to.trim())) errs.reply_to = true;
  if (!form.message.trim()) errs.message = true;
  return errs;
};
