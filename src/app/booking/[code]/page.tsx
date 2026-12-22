"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AutomationChain, type ChainRun } from "@/components/AutomationChain";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/client";
import { formatDisplayDate } from "@/lib/dates";
import { useLocale } from "@/lib/i18n";
import { money } from "@/lib/money";
import type { Reservation } from "@/lib/types";

export default function BookingPage() {
  const { code } = useParams<{ code: string }>();
  const { t } = useLocale();
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [kind, setKind] = useState("stay");
  const [error, setError] = useState("");
  const [run, setRun] = useState<ChainRun | null>(null);

  useEffect(() => {
    api<{ reservation: Reservation; kind: string }>(`/api/guest/lookup?code=${encodeURIComponent(code)}`)
      .then((data) => {
        setReservation(data.reservation);
        setKind(data.kind);
      })
      .catch((err: Error) => setError(err.message));
    api<{ run: ChainRun }>(`/api/guest/automation?code=${encodeURIComponent(code)}`)
      .then((data) => setRun(data.run))
      .catch(() => undefined);
  }, [code]);

  if (error) return <main className="shell py-16">{error}</main>;
  if (!reservation) return <main className="shell py-16">Looking up your stay…</main>;

  return (
    <main className="shell py-12 max-w-3xl">
      <p className="text-sm muted">Reservation confirmed</p>
      <h1 className="serif text-5xl mt-2">{reservation.confirmation_code}</h1>
      <div className="mt-4"><StatusPill value={reservation.status} /></div>
      <div className="card mt-8 p-6 space-y-3">
        <p><strong>{reservation.room_name || "Bolivia tour"}</strong> · {reservation.property_name || "Los Ceibos Tarija"}</p>
        {reservation.check_in ? <p>{formatDisplayDate(reservation.check_in)} → {formatDisplayDate(reservation.check_out)}</p> : null}
        <p>{reservation.guest_name}</p>
        <p>Total {money(reservation.total)}</p>
      </div>
      {kind === "overflow" ? (
        <p className="muted mt-4 leading-7">This is an overflow referral. Orlando was full, so Los Ceibos sent the stay to partner inventory. Keep the confirmation code for lookup.</p>
      ) : null}
      {kind === "stay" ? (
        <div className="card mt-4 p-6">
          <h2 className="serif text-2xl">{t("pin")}</h2>
          <p className="serif text-4xl mt-2 tracking-[0.2em]">{reservation.access_pin || "—"}</p>
          <p className="mt-3 leading-7 muted">{t("pinHelp")}</p>
          <p className="mt-4 leading-7 muted">{reservation.check_in_instructions}</p>
        </div>
      ) : null}
      {run ? <AutomationChain run={run} /> : null}
      <Link href="/my-booking" className="btn btn-ghost mt-6">{t("booking")}</Link>
    </main>
  );
}
