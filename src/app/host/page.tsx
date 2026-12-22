"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/client";
import { formatDisplayDate } from "@/lib/dates";
import { money } from "@/lib/money";
import type { Property, Reservation, Room } from "@/lib/types";

type Overview = {
  properties: Property[];
  rooms: Room[];
  reservations: Reservation[];
  stats: {
    occupancy: number;
    adr: number;
    revpar: number;
    grossRevenue: number;
    netCashFlow: number;
    progress: number;
    saved: number;
    growth: { next_property_name: string; target_amount: number };
    activeRooms: number;
    totalRooms: number;
  };
};

export default function HostHomePage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Overview>("/api/host/overview").then(setData).catch((err: Error) => setError(err.message));
  }, []);

  if (error) return <main className="shell py-16">{error}</main>;
  if (!data) return <main className="shell py-16">Opening the host desk…</main>;

  const pending = data.reservations.filter((item) => item.status === "pending");

  return (
    <main className="shell py-10">
      <p className="text-sm muted">Host desk</p>
      <h1 className="serif text-5xl mt-2">Los Ceibos Orlando operations</h1>
      <p className="muted mt-3 max-w-2xl">Two rooms are hosting Bolivian and international guests. Rooms 3 and 4 stay in renovation and owner-upcoming. Cash flow and Tarija tour commissions fund the next upgrade, then the next property.</p>

      <div className="mt-8 grid gap-4 md:grid-cols-4">
        {[
          ["Occupancy", `${Math.round(data.stats.occupancy * 100)}%`],
          ["ADR", money(data.stats.adr)],
          ["RevPAR", money(data.stats.revpar)],
          ["90-day revenue", money(data.stats.grossRevenue)],
        ].map(([label, value]) => (
          <div key={label} className="card p-5">
            <p className="text-sm muted">{label}</p>
            <p className="serif text-3xl mt-2">{value}</p>
          </div>
        ))}
      </div>

      <div className="card mt-6 p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm muted">Next property acquisition</p>
            <h2 className="serif text-3xl mt-1">{data.stats.growth.next_property_name}</h2>
          </div>
          <p>{money(data.stats.saved)} of {money(data.stats.growth.target_amount)}</p>
        </div>
        <div className="mt-4 h-3 rounded-full bg-[#ece3d6] overflow-hidden">
          <div className="h-full bg-olive" style={{ width: `${Math.round(data.stats.progress * 100)}%` }} />
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="serif text-2xl">Rooms</h2>
            <Link href="/host/properties" className="text-sm">Manage portfolio</Link>
          </div>
          <div className="mt-4 space-y-3">
            {data.rooms.map((room) => (
              <Link key={room.id} href={`/host/rooms/${room.id}`} className="flex items-center justify-between gap-3 border-b border-line pb-3">
                <span>
                  <span className="block font-medium">{room.name}</span>
                  <span className="text-sm muted">{room.property_name}</span>
                </span>
                <StatusPill value={room.status} />
              </Link>
            ))}
          </div>
        </section>
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="serif text-2xl">Needs a decision</h2>
            <Link href="/host/reservations" className="text-sm">All reservations</Link>
          </div>
          <div className="mt-4 space-y-3">
            {pending.length === 0 ? <p className="muted">No pending requests.</p> : null}
            {pending.map((item) => (
              <div key={item.id} className="border-b border-line pb-3">
                <p className="font-medium">{item.guest_name} · {item.room_name}</p>
                <p className="text-sm muted">{formatDisplayDate(item.check_in)} → {formatDisplayDate(item.check_out)}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
