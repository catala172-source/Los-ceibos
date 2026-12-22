"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { money } from "@/lib/money";
import type { Room } from "@/lib/types";

type Analytics = {
  occupancy: number;
  adr: number;
  revpar: number;
  grossRevenue: number;
  roomRevenue: number;
  upgradeSpent: number;
  upgradeBudget: number;
  operating: number;
  netCashFlow: number;
  saved: number;
  progress: number;
  growth: {
    next_property_name: string;
    target_amount: number;
    cash_on_hand: number;
    monthly_operating: number;
    notes: string;
  };
  roomPerformance: { room: Room; stays: number; revenue: number; upgradeSpent: number; roi: number | null }[];
};

export default function GrowthPage() {
  const [data, setData] = useState<Analytics | null>(null);
  const [message, setMessage] = useState("");

  async function load() {
    setData(await api<Analytics>("/api/host/analytics"));
  }

  useEffect(() => {
    load().catch((err: Error) => setMessage(err.message));
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api("/api/host/growth", {
      method: "PATCH",
      body: JSON.stringify({
        next_property_name: form.get("next_property_name"),
        target_amount: Number(form.get("target_amount")),
        cash_on_hand: Number(form.get("cash_on_hand")),
        monthly_operating: Number(form.get("monthly_operating")),
        notes: form.get("notes"),
      }),
    });
    setMessage("Acquisition goal updated.");
    await load();
  }

  if (!data) return <main className="shell py-16">{message || "Loading the growth ledger…"}</main>;

  return (
    <main className="shell py-10">
      <p className="text-sm muted">Reinvestment tracker</p>
      <h1 className="serif text-5xl mt-2">From two rooms to the next house</h1>
      <div className="mt-8 grid gap-4 md:grid-cols-4">
        {[
          ["Occupancy", `${Math.round(data.occupancy * 100)}%`],
          ["ADR", money(data.adr)],
          ["RevPAR", money(data.revpar)],
          ["Net cash flow", money(data.netCashFlow)],
        ].map(([label, value]) => (
          <div key={label} className="card p-5">
            <p className="text-sm muted">{label}</p>
            <p className="serif text-3xl mt-2">{value}</p>
          </div>
        ))}
      </div>

      <section className="card mt-6 p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="serif text-3xl">{data.growth.next_property_name}</h2>
          <p>{Math.round(data.progress * 100)}%</p>
        </div>
        <div className="mt-4 h-3 rounded-full bg-[#ece3d6] overflow-hidden">
          <div className="h-full bg-terracotta" style={{ width: `${Math.round(data.progress * 100)}%` }} />
        </div>
        <p className="muted mt-3">{money(data.saved)} reserved toward {money(data.growth.target_amount)}. Upgrade spend {money(data.upgradeSpent)} of {money(data.upgradeBudget)} budgeted.</p>
      </section>

      <section className="card mt-6 p-6 overflow-x-auto">
        <h2 className="serif text-2xl">Room upgrade ROI</h2>
        <table className="w-full mt-4 text-sm">
          <thead>
            <tr className="text-left muted">
              <th className="py-2">Room</th>
              <th>Stays</th>
              <th>Revenue</th>
              <th>Upgrade spent</th>
              <th>ROI</th>
            </tr>
          </thead>
          <tbody>
            {data.roomPerformance.map((row) => (
              <tr key={row.room.id} className="border-t border-line">
                <td className="py-3">{row.room.name}</td>
                <td>{row.stays}</td>
                <td>{money(row.revenue)}</td>
                <td>{money(row.upgradeSpent)}</td>
                <td>{row.roi == null ? "—" : `${Math.round(row.roi * 100)}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <form onSubmit={save} className="card mt-6 p-6 grid gap-3 md:grid-cols-2">
        <h2 className="serif text-2xl md:col-span-2">Acquisition goal</h2>
        <label className="field">Next property<input name="next_property_name" defaultValue={data.growth.next_property_name} /></label>
        <label className="field">Target amount<input name="target_amount" type="number" defaultValue={data.growth.target_amount} /></label>
        <label className="field">Cash on hand<input name="cash_on_hand" type="number" defaultValue={data.growth.cash_on_hand} /></label>
        <label className="field">Monthly operating<input name="monthly_operating" type="number" defaultValue={data.growth.monthly_operating} /></label>
        <label className="field md:col-span-2">Notes<textarea name="notes" rows={3} defaultValue={data.growth.notes} /></label>
        <button className="btn btn-primary" type="submit">Save goal</button>
        {message ? <p className="text-sm muted">{message}</p> : null}
      </form>
    </main>
  );
}
