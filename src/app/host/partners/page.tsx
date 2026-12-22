"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { money } from "@/lib/money";

type PartnerData = {
  ledger: { id: number; direction: string; reference_code: string; guest_name: string; gross_amount: number; commission_rate: number; commission_amount: number; status: string }[];
  boliviaGuests: { confirmation_code: string; guest_name: string; status: string; total: number; check_in: string }[];
  tours: { id: number; confirmation_code: string; guest_name: string; start_date: string; group_size: number; total: number; status: string }[];
  locksOnline: number;
  activePins: number;
  openCleaning: number;
  commissionTotal: number;
  overflow: { id: number; confirmation_code: string; guest_name: string; inventory_name: string; kind: string; check_in: string; check_out: string; total: number; status: string }[];
};

export default function PartnersPage() {
  const [data, setData] = useState<PartnerData | null>(null);
  const [error, setError] = useState("");

  async function load() {
    setData(await api<PartnerData>("/api/host/partners"));
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  if (!data) return <main className="shell py-16">{error || "Loading partner desk…"}</main>;

  return (
    <main className="shell py-10">
      <p className="text-sm muted">Los Ceibos partner tracking</p>
      <h1 className="serif text-5xl mt-2">Two-way referrals</h1>
      <div className="mt-8 grid gap-4 md:grid-cols-4">
        {[
          ["Bolivian guests in Orlando", String(data.boliviaGuests.length)],
          ["US tours to Tarija", String(data.tours.length)],
          ["Overflow referrals", String(data.overflow?.length ?? 0)],
          ["Partner commissions", money(data.commissionTotal)],
        ].map(([label, value]) => (
          <div key={label} className="card p-5">
            <p className="text-sm muted">{label}</p>
            <p className="serif text-3xl mt-2">{value}</p>
          </div>
        ))}
      </div>

      <section className="card mt-6 p-6">
        <h2 className="serif text-2xl">Bolivia → Orlando</h2>
        <div className="mt-4 space-y-2">
          {data.boliviaGuests.map((guest) => (
            <p key={guest.confirmation_code}>{guest.guest_name} · {guest.confirmation_code} · {guest.check_in} · {guest.status} · {money(guest.total)}</p>
          ))}
        </div>
      </section>

      <section className="card mt-6 p-6">
        <h2 className="serif text-2xl">US → Los Ceibos Tarija</h2>
        <div className="mt-4 space-y-3">
          {data.tours.map((tour) => (
            <div key={tour.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <p>{tour.guest_name} · {tour.confirmation_code} · {tour.start_date} · {tour.group_size} guests · {money(tour.total)} · {tour.status}</p>
              {tour.status === "requested" ? (
                <button
                  className="btn btn-olive text-sm"
                  type="button"
                  onClick={async () => {
                    await api(`/api/host/tours/${tour.id}`, { method: "PATCH", body: JSON.stringify({ status: "confirmed" }) });
                    await load();
                  }}
                >
                  Confirm tour
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      <section className="card mt-6 p-6">
        <h2 className="serif text-2xl">Overflow referrals</h2>
        <div className="mt-4 space-y-2">
          {(data.overflow ?? []).length === 0 ? <p className="muted">No overflow referrals yet.</p> : null}
          {(data.overflow ?? []).map((item) => (
            <p key={item.id}>{item.guest_name} · {item.confirmation_code} · {item.inventory_name} · {item.check_in} → {item.check_out} · {money(item.total)} · {item.status}</p>
          ))}
        </div>
      </section>

      <section className="card mt-6 p-6 overflow-x-auto">
        <h2 className="serif text-2xl">Commission ledger</h2>
        <table className="w-full mt-4 text-sm">
          <thead><tr className="text-left muted"><th className="py-2">Direction</th><th>Code</th><th>Gross</th><th>Rate</th><th>Commission</th></tr></thead>
          <tbody>
            {data.ledger.map((row) => (
              <tr key={row.id} className="border-t border-line">
                <td className="py-2">{row.direction.replaceAll("_", " ")}</td>
                <td>{row.reference_code}</td>
                <td>{money(row.gross_amount)}</td>
                <td>{row.commission_rate}%</td>
                <td>{money(row.commission_amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
