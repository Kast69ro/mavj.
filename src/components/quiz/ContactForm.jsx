"use client";

import { useRef, useState } from "react";
import emailjs from "@emailjs/browser";
import { useTranslation } from "react-i18next";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";

import {
  EMAILJS_PUBLIC_KEY,
  EMAILJS_SERVICE_ID,
  EMAILJS_TEMPLATE_ID,
  EMPTY_CONTACT_FORM,
} from "@/config/quiz";
import { validateContact } from "@/lib/quiz";

function ContactField({ label, name, type = "text", value, onChange, multiline, error, inputMode, autoComplete }) {
  const base =
    "w-full bg-white/[0.06] border rounded-xl px-4 py-3 text-base text-white placeholder-white/40 outline-none transition-colors duration-150 focus:bg-white/[0.1]";
  const border = error ? "border-red-400/70 focus:border-red-400" : "border-white/15 focus:border-[var(--accent-on-dark)]";
  const id = `cf-${name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold tracking-[0.08em] uppercase text-white/70">
        {label}
      </label>
      {multiline ? (
        <textarea id={id} name={name} value={value} onChange={onChange} rows={3} className={`${base} ${border} resize-none`} />
      ) : (
        <input
          id={id}
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          inputMode={inputMode}
          autoComplete={autoComplete}
          className={`${base} ${border}`}
        />
      )}
      {error && <span className="text-xs text-red-300">{error}</span>}
    </div>
  );
}

/** Форма связи (отправка через EmailJS) */
export default function ContactForm() {
  const { t } = useTranslation();
  const formRef = useRef(null);
  const [form, setForm] = useState(EMPTY_CONTACT_FORM);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: false }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateContact(form);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setStatus("loading");
    try {
      await emailjs.sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, formRef.current, {
        publicKey: EMAILJS_PUBLIC_KEY,
      });
      setStatus("success");
      setForm(EMPTY_CONTACT_FORM);
    } catch (err) {
      console.error("EmailJS error:", err);
      setStatus("error");
      setTimeout(() => setStatus("idle"), 4000);
    }
  };

  const fieldError = (name) => (errors[name] ? t(`contact.errors.${name}`) : "");

  if (status === "success") {
    return (
      <div className="flex flex-col items-center justify-center text-center min-h-[320px] gap-3">
        <CheckCircle2 size={44} className="text-[var(--accent-on-dark)]" />
        <p className="text-lg font-extrabold">{t("contact.successTitle")}</p>
        <p className="text-white/70 text-sm">{t("contact.successText")}</p>
        <button
          onClick={() => setStatus("idle")}
          className="mt-2 text-sm font-bold text-[var(--accent-on-dark)] hover:underline bg-transparent border-none cursor-pointer"
          style={{ fontFamily: "inherit" }}
        >
          {t("contact.sendMore")}
        </button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <div className="grid sm:grid-cols-2 gap-4">
        <ContactField label={t("contact.fields.from_name")} name="from_name" value={form.from_name} onChange={handleChange} error={fieldError("from_name")} autoComplete="name" />
        <ContactField label={t("contact.fields.phone")} name="phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={handleChange} error={fieldError("phone")} />
      </div>
      <ContactField label={t("contact.fields.reply_to")} name="reply_to" type="email" autoComplete="email" value={form.reply_to} onChange={handleChange} error={fieldError("reply_to")} />
      <ContactField label={t("contact.fields.message")} name="message" value={form.message} onChange={handleChange} error={fieldError("message")} multiline />

      {status === "error" && <p className="text-sm text-red-300 text-center">{t("contact.sendError")}</p>}

      <button
        type="submit"
        disabled={status === "loading"}
        className="mt-1 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent-on-dark)] hover:brightness-110 disabled:opacity-60 text-[var(--deep)] font-extrabold py-3.5 px-6 text-base border-none cursor-pointer transition-colors"
        style={{ fontFamily: "inherit" }}
      >
        {status === "loading" ? (
          <><Loader2 size={18} className="animate-spin" /> {t("contact.sending")}</>
        ) : (
          <>{t("contact.send")} <ArrowRight size={18} /></>
        )}
      </button>
    </form>
  );
}
