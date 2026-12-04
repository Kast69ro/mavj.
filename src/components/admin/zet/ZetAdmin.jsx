"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ADMIN_API, splitMsisdn, tokenStore } from "../api";
import s from "./ZetAdmin.module.css";

/* Кабинет ZET: статистика, абоненты (поиск, фильтр, сортировка, экспорт CSV),
   подключение и отключение номера, журнал действий. Логика перенесена из исходной страницы один в один. */

/** "btn pri" → хешированные классы CSS-модуля */
const c = (names) => names.split(" ").map((n) => s[n]).join(" ");

const LIMIT = 25;
const store = tokenStore("session");
const INITIAL_SUBS = { page: 1, state: "all", search: "", sortBy: "created_at", sortDir: "desc" };

const STATUS_RU = {
  active: "активен", paused: "ожидает списания", declined: "отклонён", unsubscribed: "отписан",
  pending_confirm: "ждёт подтверждения", stop_content: "остановлен", pending: "в обработке", pending_unsub: "отключается",
};
const ACTION_RU = {
  login: "вход", login_fail: "неудачный вход", login_locked: "блокировка входа", connect: "подключение",
  disconnect: "отключение", export: "экспорт", password_change: "смена пароля", password_fail: "неверный пароль",
};
const STATS = [
  ["Всего абонентов", "total"], ["Активные", "active"], ["Неактивные", "inactive"],
  ["Подключено сегодня", "new_today"], ["Списано сегодня", "billed_today"],
];
const SORTABLE = [["created_at", "Подключён ↕"], ["last_billed_at", "Последнее списание ↕"], ["points", "Баллы ↕"]];

const fmtNum = (n) => {
  const p = splitMsisdn(n);
  return p ? `${p.code} ${p.rest}` : String(n || "");
};

/** Ответ → JSON; не 2xx → Error(detail или «Ошибка N») */
async function jsonOrErr(r) {
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.detail || `Ошибка ${r.status}`);
  return d;
}

export default function ZetAdmin() {
  const [phase, setPhase] = useState("boot"); // boot → login | app
  const [who, setWho] = useState("");
  const [login, setLogin] = useState({ user: "", pass: "", busy: false, err: "" });

  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState("subs");
  const [query, setQuery] = useState("");
  const [subs, setSubs] = useState(INITIAL_SUBS);
  const [rows, setRows] = useState(null); // { list, total }
  const [log, setLog] = useState(null);

  const [modal, setModal] = useState(null); // { kind: "conn" | "dis" | "pwd", …поля }
  const [toast, setToast] = useState("");

  const subsRef = useRef(INITIAL_SUBS);
  const toastTimer = useRef(null);
  const queryTimer = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3500);
  }, []);

  const logout = useCallback(() => {
    store.set(null);
    setPhase("login");
  }, []);

  /** Запрос с токеном; 401 (кроме входа) — выход */
  const api = useCallback(async (path, opt = {}) => {
    const headers = { ...opt.headers };
    const t = store.get();
    if (t) headers.Authorization = `Bearer ${t}`;
    const init = { ...opt, headers };
    if (opt.json) { headers["Content-Type"] = "application/json"; init.body = JSON.stringify(opt.json); delete init.json; }
    const r = await fetch(ADMIN_API + path, init);
    if (r.status === 401 && path !== "/login") { logout(); throw new Error("Сессия истекла. Войдите снова"); }
    return r;
  }, [logout]);

  const loadStats = useCallback(() => {
    api("/stats").then(jsonOrErr).then(setStats).catch((e) => showToast(e.message));
  }, [api, showToast]);

  /** Загрузить абонентов; patch — что поменять в параметрах */
  const loadSubs = useCallback((patch = {}) => {
    const next = { ...subsRef.current, ...patch };
    subsRef.current = next;
    setSubs(next);
    const qs = new URLSearchParams({ page: next.page, limit: LIMIT, state: next.state, search: next.search, sort_by: next.sortBy, sort_dir: next.sortDir });
    api(`/subscribers?${qs}`).then(jsonOrErr)
      .then((d) => setRows({ list: d.subscribers, total: d.total }))
      .catch((e) => showToast(e.message));
  }, [api, showToast]);

  const loadLog = () => {
    api("/audit?limit=200").then(jsonOrErr).then((d) => setLog(d.items)).catch((e) => showToast(e.message));
  };

  const enter = useCallback(() => {
    setPhase("app");
    api("/me").then(jsonOrErr).then((d) => setWho(d.username)).catch(() => {});
    loadStats();
    loadSubs();
  }, [api, loadStats, loadSubs]);

  /* старт: токен в sessionStorage — читаем после загрузки в браузере */
  useEffect(() => {
    const t = setTimeout(() => (store.get() ? enter() : setPhase("login")), 0);
    return () => clearTimeout(t);
  }, [enter]);

  /* ── действия ── */
  const submitLogin = (ev) => {
    ev.preventDefault();
    setLogin((l) => ({ ...l, err: "", busy: true }));
    const fd = new URLSearchParams();
    fd.set("username", login.user.trim());
    fd.set("password", login.pass);
    fetch(`${ADMIN_API}/login`, { method: "POST", body: fd }).then(jsonOrErr)
      .then((d) => {
        store.set(d.access_token);
        setLogin((l) => ({ ...l, pass: "", busy: false }));
        setWho(d.username || "");
        enter();
      })
      .catch((e) => setLogin((l) => ({ ...l, busy: false, err: e.message })));
  };

  const openTab = (name) => {
    setTab(name);
    if (name === "log") loadLog();
  };
  const onQuery = (value) => {
    setQuery(value);
    clearTimeout(queryTimer.current);
    queryTimer.current = setTimeout(() => loadSubs({ search: value.trim(), page: 1 }), 350);
  };
  const sortBy = (key) => {
    const cur = subsRef.current;
    loadSubs(cur.sortBy === key ? { sortDir: cur.sortDir === "desc" ? "asc" : "desc", page: 1 } : { sortBy: key, sortDir: "desc", page: 1 });
  };

  const exportCsv = () => {
    const qs = new URLSearchParams({ state: subsRef.current.state, search: subsRef.current.search });
    api(`/subscribers/export?${qs}`)
      .then((r) => {
        if (!r.ok) throw new Error("Не удалось выгрузить файл");
        return r.blob();
      })
      .then((b) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(b);
        a.download = "tcell_subscribers.csv";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      })
      .catch((e) => showToast(e.message));
  };

  const field = (name) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setModal((m) => ({ ...m, [name]: value }));
  };
  const closeModal = () => setModal(null);

  /** Подключение / отключение: success — закрыть, сообщение, обновить данные; иначе текст ошибки в окне */
  const subscription = (path, payload) => {
    setModal((m) => ({ ...m, err: "", busy: true }));
    api(path, { method: "POST", json: payload }).then(jsonOrErr)
      .then((d) => {
        if (d.success) { closeModal(); showToast(d.message); loadStats(); loadSubs(); }
        else setModal((m) => m && { ...m, err: d.message });
      })
      .catch((e) => setModal((m) => m && { ...m, err: e.message }))
      .finally(() => setModal((m) => m && { ...m, busy: false }));
  };
  const confirmConn = () => {
    if (!modal.consent) { setModal({ ...modal, err: "Подтвердите согласие абонента" }); return; }
    subscription("/subscribers/connect", { msisdn: modal.num.trim(), note: modal.note.trim() });
  };
  const confirmDis = () => subscription("/subscribers/disconnect", { msisdn: modal.num, note: modal.note.trim() });
  const savePwd = () => {
    setModal((m) => ({ ...m, err: "" }));
    api("/change-password", { method: "POST", json: { old_password: modal.old, new_password: modal.next } }).then(jsonOrErr)
      .then(() => { closeModal(); showToast("Пароль изменён"); })
      .catch((e) => setModal((m) => m && { ...m, err: e.message }));
  };

  /* ── разметка ── */
  const pages = rows ? Math.max(1, Math.ceil(rows.total / LIMIT)) : null;

  return (
    <div className={s.root}>
      {phase === "login" && (
        <section className={s.login}>
          <h2>Mavj · ZET</h2>
          <p>Кабинет оператора. Войдите, чтобы управлять абонентами.</p>
          <form autoComplete="on" onSubmit={submitLogin}>
            <label htmlFor="lu">Логин</label>
            <input id="lu" type="text" name="username" autoComplete="username" required
              value={login.user} onChange={(e) => setLogin({ ...login, user: e.target.value })} />
            <label htmlFor="lp">Пароль</label>
            <input id="lp" type="password" name="password" autoComplete="current-password" required
              value={login.pass} onChange={(e) => setLogin({ ...login, pass: e.target.value })} />
            <div className={s.err}>{login.err}</div>
            <button className={c("btn pri")} style={{ width: "100%", marginTop: 6 }} disabled={login.busy}>Войти</button>
          </form>
        </section>
      )}

      {phase === "app" && (
        <div>
          <header>
            <h1>Mavj Quiz · ZET</h1>
            <span className={s.who}>{who}</span>
            <button className={c("btn sm")} onClick={() => setModal({ kind: "pwd", old: "", next: "", err: "" })}>Сменить пароль</button>
            <button className={c("btn sm")} onClick={logout}>Выйти</button>
          </header>
          <main>
            <div className={s.cards}>
              {stats && STATS.map(([label, key]) => (
                <div key={key} className={s.card}>
                  <div className={s.n}>{stats[key]}</div>
                  <div className={s.l}>{label}</div>
                </div>
              ))}
            </div>
            <div className={s.tabs}>
              <div className={c(`tab${tab === "subs" ? " on" : ""}`)} onClick={() => openTab("subs")}>Абоненты</div>
              <div className={c(`tab${tab === "log" ? " on" : ""}`)} onClick={() => openTab("log")}>Журнал действий</div>
            </div>

            {tab === "subs" && (
              <div>
                <div className={s.bar}>
                  <input type="search" placeholder="Поиск по номеру (992…)" value={query} onChange={(e) => onQuery(e.target.value)} />
                  <select value={subs.state} onChange={(e) => loadSubs({ state: e.target.value, page: 1 })}>
                    <option value="all">Все</option>
                    <option value="active">Активные</option>
                    <option value="inactive">Неактивные</option>
                  </select>
                  <button className={s.btn} onClick={exportCsv}>Экспорт CSV</button>
                  <button className={c("btn pri")} onClick={() => setModal({ kind: "conn", num: "", note: "", consent: false, err: "" })}>
                    Подключить номер
                  </button>
                </div>
                <div className={s.tw}><table>
                  <thead><tr>
                    <th>Номер</th><th>Состояние</th><th>Язык</th>
                    {SORTABLE.map(([key, label]) => <th key={key} className={s.s} onClick={() => sortBy(key)}>{label}</th>)}
                    <th />
                  </tr></thead>
                  <tbody>
                    {rows && rows.list.length === 0 && <tr><td className={s.empty} colSpan={7}>Ничего не найдено</td></tr>}
                    {rows?.list.map((x) => {
                      const active = x.state === "active";
                      return (
                        <tr key={x.msisdn}>
                          <td>{fmtNum(x.msisdn)}</td>
                          <td><span className={c(`badge ${active ? "a" : "i"}`)} title={STATUS_RU[x.status] || x.status}>{active ? "Активен" : "Неактивен"}</span></td>
                          <td>{(x.language || "").toUpperCase()}</td>
                          <td>{x.created_at || "—"}</td>
                          <td>{x.last_billed_at || "—"}</td>
                          <td>{x.points}</td>
                          <td>
                            {active || x.status === "declined" ? (
                              <button className={c("btn sm dng")} onClick={() => setModal({ kind: "dis", num: x.msisdn, note: "", err: "" })}>Отключить</button>
                            ) : (
                              <button className={c("btn sm")} onClick={() => setModal({ kind: "conn", num: x.msisdn || "", note: "", consent: false, err: "" })}>Подключить</button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table></div>
                <div className={s.pg}>
                  <button className={c("btn sm")} disabled={pages !== null && subs.page <= 1} onClick={() => subs.page > 1 && loadSubs({ page: subs.page - 1 })}>←</button>
                  <span>{rows && `Стр. ${subs.page} из ${pages} · всего ${rows.total}`}</span>
                  <button className={c("btn sm")} disabled={pages !== null && subs.page >= pages} onClick={() => loadSubs({ page: subs.page + 1 })}>→</button>
                </div>
              </div>
            )}

            {tab === "log" && (
              <div className={s.tw}><table>
                <thead><tr><th>Время (Душанбе)</th><th>Пользователь</th><th>Действие</th><th>Номер</th><th>Детали</th><th>IP</th></tr></thead>
                <tbody>
                  {log && log.length === 0 && <tr><td className={s.empty} colSpan={6}>Записей нет</td></tr>}
                  {log?.map((r, i) => (
                    <tr key={i}>
                      <td>{r.at}</td><td>{r.username}</td><td>{ACTION_RU[r.action] || r.action}</td>
                      <td>{r.msisdn ? fmtNum(r.msisdn) : ""}</td><td>{r.detail || ""}</td><td>{r.ip || ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
          </main>
        </div>
      )}

      {modal && (
        <div className={s.modal} onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
          <div className={s.mbox}>
            {modal.kind === "conn" && (
              <>
                <h3>Подключить номер</h3>
                <div style={{ color: "var(--mut)", fontSize: 13 }}>Будет оформлена подписка и выполнено первое списание (1,60 сомони).</div>
                <label htmlFor="cn">Номер абонента</label>
                <input id="cn" type="text" inputMode="numeric" placeholder="992XXXXXXXXX" value={modal.num} onChange={field("num")} />
                <label htmlFor="cnote">Основание (как абонент дал согласие)</label>
                <input id="cnote" type="text" placeholder="например: заявка в салоне №123" value={modal.note} onChange={field("note")} />
                <label className={s.chk}>
                  <input type="checkbox" checked={modal.consent} onChange={field("consent")} />
                  <span>Подтверждаю, что абонент дал согласие на подключение услуги</span>
                </label>
                <div className={s.err}>{modal.err}</div>
                <div className={s.row}>
                  <button className={s.btn} onClick={closeModal}>Отмена</button>
                  <button className={c("btn pri")} disabled={modal.busy} onClick={confirmConn}>Подключить</button>
                </div>
              </>
            )}
            {modal.kind === "dis" && (
              <>
                <h3>Отключить номер</h3>
                <div style={{ marginTop: 6 }}>Отключить <b>{fmtNum(modal.num)}</b> от услуги? Баллы абонента будут обнулены.</div>
                <label htmlFor="dnote">Комментарий (необязательно)</label>
                <input id="dnote" type="text" value={modal.note} onChange={field("note")} />
                <div className={s.err}>{modal.err}</div>
                <div className={s.row}>
                  <button className={s.btn} onClick={closeModal}>Отмена</button>
                  <button className={c("btn dng")} disabled={modal.busy} onClick={confirmDis}>Отключить</button>
                </div>
              </>
            )}
            {modal.kind === "pwd" && (
              <>
                <h3>Смена пароля</h3>
                <label htmlFor="po">Текущий пароль</label>
                <input id="po" type="password" autoComplete="current-password" value={modal.old} onChange={field("old")} />
                <label htmlFor="pnw">Новый пароль (не короче 10 символов)</label>
                <input id="pnw" type="password" autoComplete="new-password" value={modal.next} onChange={field("next")} />
                <div className={s.err}>{modal.err}</div>
                <div className={s.row}>
                  <button className={s.btn} onClick={closeModal}>Отмена</button>
                  <button className={c("btn pri")} onClick={savePwd}>Сохранить</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {toast && <div className={s.toast}>{toast}</div>}
    </div>
  );
}
