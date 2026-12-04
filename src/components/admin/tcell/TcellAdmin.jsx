"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

import { ADMIN_API, splitMsisdn, tokenStore } from "../api";
import logoFull from "@/assets/admin/tcell-logo.png";
import logoIcon from "@/assets/admin/tcell-logo-icon.png";
import s from "./TcellAdmin.module.css";

/* Кабинет Tcell: поиск абонента по номеру и отключение. Сервис 5435.
   Логика перенесена из исходной страницы один в один. */

/** "btn btn-primary" → хешированные классы CSS-модуля */
const c = (names) => names.split(" ").map((n) => s[n]).join(" ");

const LIMIT = 25;
const store = tokenStore("local");

const GROUPS = {
  active: { label: "Активен", short: "Активен", dot: "#2FB35D" },
  declined: { label: "Отклонён (нет денег)", short: "Отклонён", dot: "#E0A82E" },
  paused: { label: "На паузе", short: "На паузе", dot: "#94A3B8" },
  review: { label: "Требует проверки", short: "Требует проверки", dot: "#A855F7" },
  stop: { label: "Стоп-контент", short: "Стоп-контент", dot: "#F07F2B" },
  unsub: { label: "Отписался", short: "Отписался", dot: "#E04848" },
};
const TONES = {
  active: { bg: "#E6F4EC", c: "#1A6E3E" }, declined: { bg: "#FBF3DC", c: "#8A6508" },
  paused: { bg: "#EDF0F5", c: "#4B5A70" }, review: { bg: "#F3E8FD", c: "#7A2FB8" },
  stop: { bg: "#FDEEDD", c: "#A24A0B" }, unsub: { bg: "#FCE9E9", c: "#A32929" },
};
/** Код статуса → группа, можно ли отключить, подсказка */
const STATUSES = {
  active: { g: "active", off: true, hint: "Подписан, списания идут" },
  paused: { g: "paused", off: true, hint: "Подписка приостановлена, считается активной" },
  declined: { g: "declined", off: true, hint: "Отказ списания (недостаточно средств)" },
  pending_confirm: { g: "review", off: false, hint: "Ожидает подтверждения абонента" },
  pending: { g: "review", off: false, hint: "Ожидает подтверждения со стороны Tcell" },
  pending_unsub: { g: "review", off: false, hint: "Отключение в обработке" },
  stop_content: { g: "stop", off: false, hint: "Контент остановлен" },
  unsubscribed: { g: "unsub", off: false, hint: "Отписан" },
};
const FALLBACK = { off: false, hint: "" };
const INITIAL_LIST = { search: "", sortBy: "created_at", sortDir: "desc", page: 1 };
const EMPTY_DATA = { items: [], total: 0, loading: false, error: null, loaded: false };
const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

/* ── форматирование ── */
function Num({ m }) {
  const p = splitMsisdn(m);
  return p ? <><span>{p.code}</span> {p.rest}</> : String(m || "");
}
const plainNum = (m) => {
  const p = splitMsisdn(m);
  return p ? `${p.code} ${p.rest}` : String(m || "");
};
const dushanbeToday = () => {
  const d = new Date(Date.now() + 5 * 3600e3);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};
/** «Сегодня 09:15», «Вчера 18:40», «20 ноя 2025 07:05» — время Душанбе */
function DateCell({ value }) {
  if (!value) return <span className={s.dt}><i>—</i></span>;
  const m = /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}:\d{2})/.exec(value);
  if (!m) return <span className={s.dt}>{value}</span>;
  const diff = Math.round((dushanbeToday() - Date.UTC(+m[1], +m[2] - 1, +m[3])) / 86400e3);
  const label =
    diff === 0 ? "Сегодня"
      : diff === 1 ? "Вчера"
        : `${+m[3]} ${MONTHS[+m[2] - 1]}${+m[1] !== new Date().getFullYear() ? ` ${m[1]}` : ""}`;
  return <span className={s.dt}>{label} <i>{m[4]}</i></span>;
}
function Pill({ code }) {
  const M = STATUSES[code] ?? FALLBACK;
  const G = GROUPS[M.g];
  const T = TONES[M.g] ?? { bg: "#F1EEF3", c: "#5A5061" };
  const tip = (G ? `${G.label}${M.hint ? ` — ${M.hint}` : ""} · ` : "") + code;
  return (
    <span className={s.pill} title={tip} style={{ background: T.bg, color: T.c }}>
      <span className={s.dot} style={{ background: G ? G.dot : "#9A90A1" }} />
      {G ? G.short : code}
    </span>
  );
}
function Lang({ value, style }) {
  const v = String(value || "").toUpperCase();
  const cls = v === "TJ" || v === "TG" ? " tj" : v === "RU" ? " ru" : "";
  return <span className={c(`lang${cls}`)} style={style}>{value || "—"}</span>;
}

/** Номера страниц: 1, …, текущая ±1, …, последняя */
function pageNumbers(cur, pages) {
  return [...new Set([1, pages, cur - 1, cur, cur + 1])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
}

export default function TcellAdmin() {
  /* boot — проверяем сохранённый токен (ничего не показываем), login, app */
  const [phase, setPhase] = useState("boot");
  const [username, setUsername] = useState("");
  const [login, setLogin] = useState({ user: "", pass: "", busy: false, msg: null });
  const [menuOpen, setMenuOpen] = useState(false);

  const [query, setQuery] = useState("");
  const [list, setList] = useState(INITIAL_LIST);
  const [data, setData] = useState(EMPTY_DATA);

  const [off, setOff] = useState(null); // { target, note, busy, msg }
  const [pwd, setPwd] = useState(null); // { old, next, busy, msg }
  const [toast, setToast] = useState(null);

  const loginUser = useRef(null);
  const loginPass = useRef(null);
  const pwdOld = useRef(null);
  const accRef = useRef(null);
  const reqId = useRef(0);
  const listRef = useRef(INITIAL_LIST); // параметры списка для запросов из обработчиков
  const toastTimer = useRef(null);
  const queryTimer = useRef(null);
  const offBusy = Boolean(off?.busy);

  const showToast = useCallback((text, err) => {
    setToast({ text, err });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  /* выход: msg — сообщение на форме входа (info — фиолетовое, иначе красное) */
  const logout = useCallback((msg, info) => {
    store.set(null);
    setPhase("login");
    setOff(null);
    setPwd(null);
    setMenuOpen(false);
    setLogin((l) => ({ ...l, pass: "", msg: msg ? { text: msg, info } : null, focus: Date.now() }));
  }, []);

  /** Запрос к API. Ошибка → { status, detail }; 401 — выход с «Сессия истекла» */
  const api = useCallback(async (path, opts = {}) => {
    const headers = { ...opts.headers };
    const t = store.get();
    if (t && !opts.noAuth) headers.Authorization = `Bearer ${t}`;
    let body = opts.body;
    if (opts.json) { headers["Content-Type"] = "application/json"; body = JSON.stringify(opts.json); }
    let r;
    try {
      r = await fetch(ADMIN_API + path, { method: opts.method || "GET", headers, body });
    } catch {
      throw { status: 0, detail: "Нет связи с сервером. Проверьте интернет и повторите" };
    }
    const txt = await r.text();
    let d = null;
    try { d = txt ? JSON.parse(txt) : null; } catch { /* не JSON */ }
    if (r.ok) return d;
    const detail = d && d.detail ? (typeof d.detail === "string" ? d.detail : "Ошибка запроса") : `Ошибка сервера (${r.status})`;
    if (r.status === 401 && !opts.noAuth) logout("Сессия истекла. Войдите снова", true);
    throw { status: r.status, detail };
  }, [logout]);

  /** Загрузить список: patch — что поменять в параметрах (поиск, сортировка, страница).
      Ищем только от 4 цифр; ответ на устаревший запрос отбрасывается */
  const loadList = useCallback((patch = {}) => {
    const next = { ...listRef.current, ...patch };
    listRef.current = next;
    setList(next);
    const id = ++reqId.current;
    if (next.search.length < 4) {
      setData(EMPTY_DATA);
      return;
    }
    setData((d) => ({ ...d, loading: true, error: null }));
    const p = new URLSearchParams({ page: next.page, limit: LIMIT, state: "all", search: next.search, sort_by: next.sortBy, sort_dir: next.sortDir });
    api(`/subscribers?${p}`)
      .then((d) => {
        if (id !== reqId.current) return;
        setData({ items: d.subscribers || [], total: d.total || 0, loading: false, error: null, loaded: true });
      })
      .catch((e) => {
        if (id !== reqId.current || e.status === 401) return;
        setData((d) => ({ ...d, items: [], loading: false, error: e.detail, loaded: true })); // total прежний — как в исходнике
      });
  }, [api]);

  const start = useCallback((name) => {
    setUsername(name || "");
    setPhase("app");
    loadList();
  }, [loadList]);

  /* старт: токен хранится в браузере, поэтому проверяем его после загрузки.
     Есть токен — спрашиваем /me, иначе форма входа */
  useEffect(() => {
    // api() асинхронная: состояние меняется только после ответа сервера, не синхронно в эффекте
    // eslint-disable-next-line react-hooks/set-state-in-effect
    const check = store.get() ? api("/me").then((d) => start(d.username)) : Promise.reject({ status: -1 });
    check.catch((e) => {
      if (e.status === -1) logout();
      else if (e.status !== 401) logout(e.detail);
    });
  }, [api, start, logout]);

  /* фокус на форме входа: логин, а если он уже введён — пароль */
  useEffect(() => {
    if (phase !== "login") return;
    (loginUser.current?.value ? loginPass.current : loginUser.current)?.focus();
  }, [phase, login.focus]);

  const needQ = list.search.length < 4;

  /* меню аккаунта: закрыть по клику снаружи */
  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e) => { if (!accRef.current?.contains(e.target)) setMenuOpen(false); };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [menuOpen]);

  /* Escape закрывает окна и меню (кроме идущего отключения) */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !offBusy) { setOff(null); setPwd(null); setMenuOpen(false); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [offBusy]);

  /* фокус на «Текущий пароль» при открытии окна смены пароля */
  const pwdFocus = pwd?.focus;
  useEffect(() => { if (pwdFocus) pwdOld.current?.focus(); }, [pwdFocus]);

  /* ── действия ── */
  const submitLogin = (e) => {
    e.preventDefault();
    if (login.busy) return;
    setLogin((l) => ({ ...l, busy: true }));
    const body = new URLSearchParams({ username: login.user.trim(), password: login.pass });
    api("/login", { method: "POST", noAuth: true, body, headers: { "Content-Type": "application/x-www-form-urlencoded" } })
      .then((d) => {
        store.set(d.access_token);
        setLogin((l) => ({ ...l, pass: "", busy: false }));
        start(d.username);
      })
      .catch((err) => setLogin((l) => ({ ...l, busy: false, msg: { text: err.detail } })));
  };

  const onQuery = (value) => {
    setQuery(value);
    clearTimeout(queryTimer.current);
    queryTimer.current = setTimeout(() => loadList({ search: value.replace(/\D/g, ""), page: 1 }), 300);
  };
  const sortBy = (key) => {
    const l = listRef.current;
    loadList({ sortDir: l.sortBy === key && l.sortDir === "desc" ? "asc" : "desc", sortBy: key, page: 1 });
  };
  const goPage = (n) => {
    loadList({ page: n });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const resetFilters = () => {
    clearTimeout(queryTimer.current);
    setQuery("");
    loadList({ search: "", page: 1 });
  };
  const reload = () => loadList();

  const confirmOff = () => {
    if (!off || off.busy) return;
    setOff({ ...off, busy: true, msg: null });
    api("/subscribers/disconnect", { method: "POST", json: { msisdn: off.target.msisdn, note: off.note.trim() } })
      .then((d) => {
        if (d && d.success) { setOff(null); showToast(d.message || "Номер отключён"); reload(); }
        else setOff((o) => o && { ...o, busy: false, msg: (d && d.message) || "Не удалось отключить" });
      })
      .catch((e) => { if (e.status !== 401) setOff((o) => o && { ...o, busy: false, msg: e.detail }); });
  };

  const openPwd = () => { setMenuOpen(false); setPwd({ old: "", next: "", busy: false, msg: null, focus: Date.now() }); };
  const submitPwd = (e) => {
    e.preventDefault();
    if (pwd.next.length < 5) { setPwd({ ...pwd, msg: "Новый пароль должен быть не короче 5 символов" }); return; }
    setPwd({ ...pwd, busy: true });
    api("/change-password", { method: "POST", json: { old_password: pwd.old, new_password: pwd.next } })
      .then(() => { setPwd(null); showToast("Пароль изменён"); })
      .catch((err) => { if (err.status !== 401) setPwd((p) => p && { ...p, busy: false, msg: err.detail }); });
  };

  /* ── разметка ── */
  const pages = Math.max(1, Math.ceil(data.total / LIMIT));
  const arrow = (key) => (key === list.sortBy ? (list.sortDir === "desc" ? "↓" : "↑") : "↕");
  const offBtn = (x) =>
    (STATUSES[x.status] ?? FALLBACK).off && (
      <button className={s["btn-off"]} type="button" onClick={() => setOff({ target: x, note: "", busy: false, msg: null })}>
        Отключить
      </button>
    );

  let listState = null;
  if (needQ) listState = <div className={s.muted} style={{ fontSize: 15 }}>Введите номер абонента в поиске выше (не меньше 4 цифр)</div>;
  else if (data.error) listState = (
    <>
      <div style={{ fontSize: 15, fontWeight: 500 }}>Не удалось загрузить список</div>
      <div className={s.muted} style={{ fontSize: 14 }}>{data.error}</div>
      <button className={s.btn} style={{ marginTop: 8 }} onClick={reload}>Повторить</button>
    </>
  );
  else if (data.loading && data.items.length === 0) listState = <span className={c("spin spin-dark")} />;
  else if (data.loaded && data.items.length === 0) listState = (
    <>
      <div style={{ fontSize: 15, fontWeight: 500 }}>Абонент не найден</div>
      <div className={s.muted} style={{ fontSize: 14 }}>Номер не подписан на сервис 5435 или введён с ошибкой</div>
      <button className={s.btn} style={{ marginTop: 8 }} onClick={resetFilters}>Сбросить фильтры</button>
    </>
  );
  const items = needQ || data.error ? [] : data.items;
  const dim = data.loading ? { opacity: 0.5 } : undefined;

  return (
    <div className={s.root}>
      {phase === "login" && (
        <div className={s.login}>
          <form className={s.card} onSubmit={submitLogin} autoComplete="on">
            <Image src={logoFull} alt="Tcell" style={{ height: 40, width: "auto", alignSelf: "flex-start" }} priority />
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ fontSize: 20, fontWeight: 600 }}>Вход в админку</div>
              <div className={s.muted} style={{ fontSize: 14 }}>Сервис 5435</div>
            </div>
            {login.msg && <div className={c(`alert ${login.msg.info ? "alert-info" : "alert-err"}`)}>{login.msg.text}</div>}
            <label className={s.field}>Логин
              <input ref={loginUser} className={s.input} name="username" autoComplete="username" required
                value={login.user} onChange={(e) => setLogin({ ...login, user: e.target.value })} />
            </label>
            <label className={s.field}>Пароль
              <input ref={loginPass} className={s.input} type="password" name="password" autoComplete="current-password" required
                value={login.pass} onChange={(e) => setLogin({ ...login, pass: e.target.value })} />
            </label>
            <button className={c("btn btn-primary")} type="submit" disabled={login.busy} style={{ height: 44, fontSize: 15 }}>
              {login.busy ? "Входим…" : "Войти"}
            </button>
          </form>
        </div>
      )}

      {phase === "app" && (
        <div>
          <header>
            <div className={c("wrap hbar")}>
              <Image className={s["logo-full"]} src={logoFull} alt="Tcell" priority />
              <Image className={s["logo-icon"]} src={logoIcon} alt="Tcell" priority />
              <div className={s.acc} ref={accRef}>
                <button className={s["acc-btn"]} type="button" onClick={() => setMenuOpen((v) => !v)}>
                  <span className={s.avatar}>{username.slice(0, 2).toUpperCase()}</span>
                  <span className={s.uname}>{username}</span>
                  <svg width="12" height="12" viewBox="0 0 12 12"><path d="M3 4.5L6 7.5L9 4.5" fill="none" stroke="#6E6475" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
                {menuOpen && (
                  <div className={s.menu}>
                    <div className={s["menu-head"]}>
                      <span style={{ fontSize: 14, fontWeight: 600 }}>{username}</span>
                      <span className={s.muted} style={{ fontSize: 12 }}>Администратор Tcell</span>
                    </div>
                    <button type="button" onClick={openPwd}>Сменить пароль</button>
                    <button type="button" onClick={() => logout()} style={{ color: "#B42A33" }}>Выйти</button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className={s.wrap}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <h1>Абоненты</h1>
              <div className={s.muted} style={{ fontSize: 14 }}>Проверка статуса и отключение · время Душанбе (UTC+5)</div>
            </div>

            <div className={s.panel}>
              <div className={s.toolbar}>
                <div className={s.search}>
                  <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="7" cy="7" r="5" fill="none" stroke="#9A90A1" strokeWidth="1.6" /><line x1="11" y1="11" x2="14.5" y2="14.5" stroke="#9A90A1" strokeWidth="1.6" strokeLinecap="round" /></svg>
                  <input inputMode="numeric" placeholder="Проверить номер: 992 90 000 00 00" value={query} onChange={(e) => onQuery(e.target.value)} />
                </div>
                {!needQ && (
                  <div className={s.sortchips}><span className={s.muted}>Сортировка:</span>
                    {[["created_at", "Подключён"], ["last_billed_at", "Списание"]].map(([key, label]) => (
                      <button key={key} className={c(`chip${key === list.sortBy ? " on" : ""}`)} type="button" onClick={() => sortBy(key)}>
                        {label} {arrow(key)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {!needQ && (
                <div className={s["tbl-wrap"]}><div className={s.tbl}>
                  <div className={c("tr th")}>
                    <div>Номер</div><div>Статус</div><div>Язык</div>
                    {[["created_at", "Подключён"], ["last_billed_at", "Последнее списание"]].map(([key, label]) => (
                      <button key={key} className={key === list.sortBy ? s.on : undefined} type="button" onClick={() => sortBy(key)}>
                        {label}<span>{arrow(key)}</span>
                      </button>
                    ))}
                    <div />
                  </div>
                  <div style={dim}>
                    {items.map((x) => (
                      <div key={x.msisdn} className={c("tr td")}>
                        <div className={s.num}><Num m={x.msisdn} /></div>
                        <div><Pill code={x.status} /></div>
                        <div><Lang value={x.language} /></div>
                        <div><DateCell value={x.created_at} /></div>
                        <div><DateCell value={x.last_billed_at} /></div>
                        <div className={s.act}>{offBtn(x)}</div>
                      </div>
                    ))}
                  </div>
                </div></div>
              )}
              {!needQ && (
                <div className={s.cards} style={dim}>
                  {items.map((x) => (
                    <div key={x.msisdn} className={s.mcard}>
                      <div className={s.mtop}>
                        <div className={s.num} style={{ fontWeight: 600, fontSize: 15 }}><Num m={x.msisdn} /></div>
                        <Pill code={x.status} />
                      </div>
                      <div className={s.mgrid}>
                        <span className={s.muted}>Подключён</span><DateCell value={x.created_at} />
                        <span className={s.muted}>Списание</span><DateCell value={x.last_billed_at} />
                        <span className={s.muted}>Язык</span><Lang value={x.language} style={{ justifySelf: "start" }} />
                      </div>
                      {offBtn(x)}
                    </div>
                  ))}
                </div>
              )}
              {listState && <div className={s.state}>{listState}</div>}

              {!needQ && (
                <div className={s.foot}>
                  <div className={s.pager}>
                    <button className={s.pg} disabled={list.page <= 1} onClick={() => goPage(list.page - 1)}>‹</button>
                    {pageNumbers(list.page, pages).map((n, i, arr) => (
                      <Fragment key={n}>
                        {i > 0 && n - arr[i - 1] > 1 && <span style={{ padding: "0 4px" }}>…</span>}
                        <button className={c(`pg${n === list.page ? " on" : ""}`)} onClick={() => goPage(n)}>{n}</button>
                      </Fragment>
                    ))}
                    <button className={s.pg} disabled={list.page >= pages} onClick={() => goPage(list.page + 1)}>›</button>
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      )}

      {off && (
        <div className={s.overlay} onClick={(e) => { if (e.target === e.currentTarget && !off.busy) setOff(null); }}>
          <div className={s.modal}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <h2>Отключить {plainNum(off.target.msisdn)}?</h2>
              <div className={s.muted} style={{ fontSize: 14, lineHeight: 1.5 }}>Подписка на сервис 5435 будет отменена. Абоненту придёт SMS об отключении.</div>
            </div>
            <label className={s.field}>
              Основание <span style={{ fontWeight: 400, color: "#9A90A1" }}>необязательно</span>
              <textarea className={s.input} rows={2} placeholder="Например: обращение абонента в call-центр"
                value={off.note} onChange={(e) => setOff({ ...off, note: e.target.value })} />
            </label>
            {off.msg && <div className={c("alert alert-err")}>{off.msg}</div>}
            <div className={s.actions}>
              <button className={s.btn} type="button" disabled={off.busy} onClick={() => setOff(null)}>Отмена</button>
              <button className={c("btn btn-danger")} type="button" disabled={off.busy} onClick={confirmOff}>
                {off.busy ? <><span className={s.spin} />Отключаем…</> : "Отключить"}
              </button>
            </div>
          </div>
        </div>
      )}

      {pwd && (
        <div className={s.overlay} onClick={(e) => { if (e.target === e.currentTarget) setPwd(null); }}>
          <form className={s.modal} onSubmit={submitPwd}>
            <h2>Смена пароля</h2>
            <label className={s.field}>Текущий пароль
              <input ref={pwdOld} className={s.input} type="password" autoComplete="current-password" required
                value={pwd.old} onChange={(e) => setPwd({ ...pwd, old: e.target.value })} />
            </label>
            <label className={s.field}>Новый пароль
              <input className={s.input} type="password" autoComplete="new-password" required
                value={pwd.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} />
              <span style={{ fontWeight: 400, color: pwd.next.length >= 5 ? "#1A6E3E" : "#9A90A1" }}>
                {pwd.next.length >= 5 ? "Подходит" : `Минимум 5 символов · сейчас ${pwd.next.length}`}
              </span>
            </label>
            {pwd.msg && <div className={c("alert alert-err")}>{pwd.msg}</div>}
            <div className={s.actions}>
              <button className={s.btn} type="button" onClick={() => setPwd(null)}>Отмена</button>
              <button className={c("btn btn-primary")} type="submit" disabled={pwd.busy}>Сохранить</button>
            </div>
          </form>
        </div>
      )}

      {toast && <div className={c(`toast${toast.err ? " err" : ""}`)}>{toast.text}</div>}
    </div>
  );
}
