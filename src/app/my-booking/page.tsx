"use client";

import { FormEvent, useState } from "react";
import { AutomationChain, type ChainRun } from "@/components/AutomationChain";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/client";
import { formatDisplayDate } from "@/lib/dates";
import { rememberBookingEmail } from "@/lib/guestSession";
import { useLocale } from "@/lib/i18n";
import { money } from "@/lib/money";
import type { Reservation } from "@/lib/types";

export default function MyBookingPage() {
  const { t } = useLocale();
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [reservation, setReservation] = useState<(Reservation & { start_date?: string; tour_name?: string }) | null>(null);
  const [kind, setKind] = useState("stay");
  const [error, setError] = useState("");
  const [run, setRun] = useState<ChainRun | null>(null);

  async function lookup(event?: FormEvent) {
    event?.preventDefault();
    setError("");
    try {
      const query = `code=${encodeURIComponent(code)}&email=${encodeURIComponent(email)}`;
      const data = await api<{ reservation: Reservation & { start_date?: string }; kind: string }>(
        `/api/guest/lookup?${query}`,
      );
      rememberBookingEmail(email);
      setReservation(data.reservation);
      setKind(data.kind);
      api<{ run: ChainRun }>(`/api/guest/automation?${query}`)
        .then((chain) => setRun(chain.run))
        .catch(() => setRun(null));
    } catch (err) {
      setReservation(null);
      setError(err instanceof Error ? err.message : "Lookup failed");
    }
  }

  async function cancel() {
    if (!reservation) return;
    const data = await api<{ reservation: Reservation }>("/api/guest/cancel", {
      method: "POST",
      body: JSON.stringify({ code: reservation.confirmation_code, email }),
    });
    setReservation(data.reservation);
  }

  async function checkout() {
    if (!reservation) return;
    try {
      await api("/api/guest/checkout", { method: "POST", body: JSON.stringify({ code: reservation.confirmation_code, email }) });
      await lookup();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    }
  }

  async function face(enrolled: boolean) {
    if (!reservation) return;
    await api("/api/guest/face", {
      method: "POST",
      body: JSON.stringify({ code: reservation.confirmation_code, email, enrolled }),
    });
    await lookup();
  }

  return (
    <main className="shell py-12 max-w-3xl">
      <p className="text-sm muted">{t("booking")}</p>
      <h1 className="serif text-5xl mt-2">{t("booking")}</h1>
      <form onSubmit={lookup} className="card mt-6 p-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <label className="field">
          {t("code")}
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="LC-…" required />
        </label>
        <label className="field">
          Email
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
        </label>
        <button className="btn btn-primary sm:self-end" type="submit">{t("lookup")}</button>
      </form>
      {error ? <p className="mt-4 text-[#8d2f2f]">{error}</p> : null}
      {reservation ? (
        <div className="card mt-6 p-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="serif text-3xl">{reservation.confirmation_code}</h2>
            <StatusPill value={reservation.status} />
          </div>
          <p>{reservation.room_name || reservation.tour_name} · {reservation.property_name || "Los Ceibos Tarija"}</p>
          {reservation.check_in ? <p>{formatDisplayDate(reservation.check_in)} → {formatDisplayDate(reservation.check_out)}</p> : null}
          {reservation.start_date ? <p>{formatDisplayDate(reservation.start_date)}</p> : null}
          <p>{reservation.guest_name} · {money(reservation.total)}</p>
          {kind === "stay" ? (
            <>
              <div>
                <h3 className="serif text-xl mt-4">{t("pin")}</h3>
                <p className="serif text-4xl mt-2 tracking-[0.18em]">{reservation.access_pin || "Issued when confirmed"}</p>
                <p className="muted mt-2 leading-7">{t("pinHelp")}</p>
              </div>
              <div>
                <h3 className="serif text-xl mt-4">{t("face")}</h3>
                <p className="muted mt-2">{t("faceHelp")}</p>
                <p className="mt-2">{reservation.face_enrolled ? "Enrolled" : "Not enrolled"}</p>
                <div className="mt-3 flex gap-2">
                  <button className="btn btn-olive text-sm" type="button" onClick={() => face(true)}>{t("enrollFace")}</button>
                  <button className="btn btn-ghost text-sm" type="button" onClick={() => face(false)}>{t("clearFace")}</button>
                </div>
              </div>
              <p className="muted leading-7">{reservation.check_in_instructions}</p>
              {reservation.status === "pending" || reservation.status === "confirmed" ? (
                <button className="btn btn-ghost mt-3" type="button" onClick={cancel}>{t("cancel")}</button>
              ) : null}
              {reservation.status === "checked_in" || reservation.status === "confirmed" ? (
                <button className="btn btn-primary mt-3" type="button" onClick={checkout}>{t("checkoutStay")}</button>
              ) : null}
            </>
          ) : kind === "overflow" ? (
            <p className="muted">Overflow referral saved. Los Ceibos routed this stay to partner inventory because the Orlando rooms were full. The partner desk tracks the referral.</p>
          ) : (
            <p className="muted">Tour request saved. The host desk confirms Los Ceibos Tarija dates from the partner view.</p>
          )}
        </div>
      ) : null}
      {run ? <AutomationChain run={run} /> : null}
    </main>
  );
}
