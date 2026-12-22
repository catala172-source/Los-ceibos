"use client";

import { useEffect, useState } from "react";
import { AutomationChain, type ChainRun } from "@/components/AutomationChain";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/client";
import { formatDisplayDate } from "@/lib/dates";
import { money } from "@/lib/money";
import type { Reservation, ReservationStatus } from "@/lib/types";

const FILTERS = ["all", "pending", "confirmed", "checked_in", "checked_out", "completed", "canceled"];

export default function HostReservationsPage() {
  const [status, setStatus] = useState("all");
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [instructions, setInstructions] = useState<Record<number, string>>({});
  const [runs, setRuns] = useState<Record<string, ChainRun>>({});

  async function load(next = status) {
    const data = await api<{ reservations: Reservation[] }>(`/api/host/reservations?status=${next}`);
    setReservations(data.reservations);
    setNotes(Object.fromEntries(data.reservations.map((item) => [item.id, item.host_notes])));
    setInstructions(Object.fromEntries(data.reservations.map((item) => [item.id, item.check_in_instructions || ""])));
    const payload = await api<{ runs: (ChainRun & { reference_code: string })[] }>("/api/host/automations");
    setRuns(Object.fromEntries(payload.runs.map((run) => [run.reference_code, run])));
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, [status]);

  async function patch(id: number, body: Record<string, unknown>) {
    try {
      await api(`/api/host/reservations/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  }

  return (
    <main className="shell py-10">
      <p className="text-sm muted">Reservations</p>
      <h1 className="serif text-5xl mt-2">Arrivals, holds, and history</h1>
      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button key={item} className={`btn text-sm ${status === item ? "btn-olive" : "btn-ghost"}`} type="button" onClick={() => setStatus(item)}>
            {item.replace("_", " ")}
          </button>
        ))}
      </div>
      {error ? <p className="mt-4 text-[#8d2f2f]">{error}</p> : null}
      <div className="mt-6 space-y-4">
        {reservations.map((item) => (
          <article key={item.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="serif text-2xl">{item.guest_name}</h2>
                <p className="muted">{item.room_name} · {item.confirmation_code}</p>
              </div>
              <StatusPill value={item.status} />
            </div>
            <p className="mt-3">{formatDisplayDate(item.check_in)} → {formatDisplayDate(item.check_out)} · {item.guests} guests · {money(item.total)}</p>
            <p className="mt-2 text-sm">PIN {item.access_pin || "—"} · {item.guest_origin} · face {item.face_enrolled ? "enrolled" : "PIN fallback"}</p>
            {item.special_requests ? <p className="mt-2 text-sm">Guest note: {item.special_requests}</p> : null}
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="field">
                Host notes
                <textarea rows={3} value={notes[item.id] ?? ""} onChange={(e) => setNotes({ ...notes, [item.id]: e.target.value })} />
              </label>
              <label className="field">
                Check-in instructions
                <textarea rows={3} value={instructions[item.id] ?? ""} onChange={(e) => setInstructions({ ...instructions, [item.id]: e.target.value })} />
              </label>
            </div>
            {runs[item.confirmation_code] ? <AutomationChain run={runs[item.confirmation_code]} /> : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="btn btn-ghost text-sm" type="button" onClick={() => patch(item.id, { host_notes: notes[item.id], check_in_instructions: instructions[item.id] })}>Save notes</button>
              {item.status === "pending" ? (
                <>
                  <button className="btn btn-primary text-sm" type="button" onClick={() => patch(item.id, { status: "confirmed" as ReservationStatus })}>Approve</button>
                  <button className="btn btn-ghost text-sm" type="button" onClick={() => patch(item.id, { status: "canceled" as ReservationStatus })}>Decline</button>
                </>
              ) : null}
              {item.status === "confirmed" ? (
                <button className="btn btn-olive text-sm" type="button" onClick={() => patch(item.id, { status: "checked_in" as ReservationStatus })}>Mark checked in</button>
              ) : null}
              {item.status === "checked_in" ? (
                <button className="btn btn-olive text-sm" type="button" onClick={() => patch(item.id, { status: "checked_out" as ReservationStatus })}>Mark checked out</button>
              ) : null}
              {item.status === "checked_out" ? (
                <button className="btn btn-olive text-sm" type="button" onClick={() => patch(item.id, { status: "completed" as ReservationStatus })}>Mark completed</button>
              ) : null}
              <button
                className="btn btn-ghost text-sm"
                type="button"
                onClick={async () => {
                  await api("/api/host/access/regenerate", { method: "POST", body: JSON.stringify({ reservationId: item.id }) });
                  await load();
                }}
              >
                Regenerate PIN
              </button>
              {item.status === "confirmed" || item.status === "pending" ? (
                <button className="btn btn-ghost text-sm" type="button" onClick={() => patch(item.id, { status: "canceled" as ReservationStatus })}>Cancel</button>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
