import { Trophy } from "lucide-react";

import { SectionHeader } from "@/components/primitives";
import { fmtDate } from "@/lib/operatorPublic";

/* Победители (winners, past_winners) — из API. Номера уже замаскированы бэкендом.
   Без хуков: t передаётся снаружи. */

function WinnerCard({ w, t }) {
  return (
    <article className="rounded-3xl bg-white border border-[var(--line)] p-5 flex items-center gap-4">
      {w.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- фото с API
        <img src={w.photoUrl} alt={w.name ?? ""} loading="lazy" className="w-16 h-16 rounded-2xl object-cover shrink-0" />
      ) : (
        <span className="w-16 h-16 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
          <Trophy size={26} aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0">
        {w.place != null && <p className="text-xs font-bold tracking-[0.1em] uppercase text-[var(--accent-text)] mb-0.5">{t("place", { place: w.place })}</p>}
        {w.name && <p className="text-base font-extrabold truncate">{w.name}</p>}
        <p className="text-sm font-semibold tabular-nums text-[var(--muted)]">{w.phone}</p>
        {w.prize && <p className="text-sm font-bold mt-1">{w.prize}</p>}
      </div>
    </article>
  );
}

/** Победители периода + прошлых периодов. Пока победителей нет — блок не показывается */
export function WinnersContent({ winners, pastWinners, t }) {
  return (
    <div className="max-w-[1120px] mx-auto">
      {winners.length > 0 && (
        <>
          <SectionHeader eyebrow={t("winners.eyebrow")} title={t("winners.title")} />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {winners.map((w) => <WinnerCard key={w.key} w={w} t={t} />)}
          </div>
        </>
      )}
      {pastWinners.length > 0 && (
        <div className={winners.length > 0 ? "mt-14" : ""}>
          <h3 className="text-2xl font-extrabold tracking-[-0.02em] mb-6 text-center">{t("winners.past")}</h3>
          <div className="flex flex-col gap-8">
            {pastWinners.map((pw, i) => (
              <div key={pw.period?.id ?? i}>
                {pw.period && (
                  <p className="text-sm font-semibold text-[var(--muted)] mb-3">
                    <span className="text-[var(--ink)] first-letter:uppercase inline-block">{pw.period.name}</span>
                    {pw.period.start && pw.period.end && <span className="tabular-nums">, {fmtDate(pw.period.start)} – {fmtDate(pw.period.end)}</span>}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pw.winners.map((w) => <WinnerCard key={w.key} w={w} t={t} />)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
