"use client";

import { useEffect, useMemo, useState } from "react";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/client";
import { addDays, formatDisplayDate, todayISO } from "@/lib/dates";
import type { CalendarBlock, Reservation, Room } from "@/lib/types";

type CalendarData = {
  start: string;
  end: string;
  rooms: Room[];
  reservations: Reservation[];
  blocks: CalendarBlock[];
};

export default function HostCalendarPage() {
  const [start, setStart] = useState(todayISO());
  const [data, setData] = useState<CalendarData | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<{ roomId: number; date: string } | null>(null);
  const [guestName, setGuestName] = useState("");
  const days = 21;

  async function load(nextStart = start) {
    const payload = await api<CalendarData>(`/api/host/calendar?start=${nextStart}&days=${days}`);
    setData(payload);
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, [start]);

  const dates = useMemo(() => Array.from({ length: days }, (_, index) => addDays(start, index)), [start]);

  function cell(roomId: number, date: string) {
    const reservation = data?.reservations.find(
      (item) => item.room_id === roomId && date >= item.check_in && date < item.check_out,
    );
    const block = data?.blocks.find((item) => item.room_id === roomId && date >= item.start_date && date < item.end_date);
    return { reservation, block };
  }

  async function blockSelected() {
    if (!selected) return;
    try {
      await api("/api/host/blocks", {
        method: "POST",
        body: JSON.stringify({ roomId: selected.roomId, start: selected.date, end: addDays(selected.date, 1), reason: "Host block" }),
      });
      setSelected(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not block");
    }
  }

  async function bookSelected() {
    if (!selected) return;
    try {
      await api("/api/host/reservations", {
        method: "POST",
        body: JSON.stringify({
          roomId: selected.roomId,
          checkIn: selected.date,
          checkOut: addDays(selected.date, 2),
          guestName: guestName || "Manual guest",
          guests: 2,
        }),
      });
      setSelected(null);
      setGuestName("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add booking");
    }
  }

  async function unblock(id: number) {
    await api(`/api/host/blocks/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <main className="shell py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm muted">Multi-room calendar</p>
          <h1 className="serif text-5xl mt-2">Every room, every night</h1>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-ghost" type="button" onClick={() => setStart(addDays(start, -7))}>Previous week</button>
          <button className="btn btn-ghost" type="button" onClick={() => setStart(todayISO())}>Today</button>
          <button className="btn btn-ghost" type="button" onClick={() => setStart(addDays(start, 7))}>Next week</button>
        </div>
      </div>
      {error ? <p className="mt-4 text-[#8d2f2f]">{error}</p> : null}

      <div className="card mt-6 overflow-x-auto">
        <table className="min-w-[980px] w-full text-sm">
          <thead>
            <tr>
              <th className="text-left p-3 sticky left-0 bg-[var(--paper-2)]">Room</th>
              {dates.map((date) => (
                <th key={date} className="p-2 font-medium">
                  <span className="block text-xs muted">{formatDisplayDate(date).split(",")[0]}</span>
                  {date.slice(8)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data?.rooms.map((room) => (
              <tr key={room.id} className="border-t border-line">
                <td className="p-3 sticky left-0 bg-[var(--paper-2)]">
                  <div className="font-medium">{room.name}</div>
                  <StatusPill value={room.status} />
                </td>
                {dates.map((date) => {
                  const { reservation, block } = cell(room.id, date);
                  const tone = reservation
                    ? reservation.status === "pending"
                      ? "bg-gold-soft"
                      : reservation.status === "checked_in"
                        ? "bg-[#f6e4dc]"
                        : "bg-olive-soft"
                    : block
                      ? "bg-[#eceae6]"
                      : "bg-white";
                  return (
                    <td key={date} className="p-1">
                      <button
                        type="button"
                        className={`h-12 w-full rounded-lg border border-line text-[11px] px-1 ${tone}`}
                        onClick={() => setSelected({ roomId: room.id, date })}
                      >
                        {reservation ? reservation.guest_name.split(" ")[0] : block ? "Block" : ""}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected ? (
        <div className="card mt-6 p-5">
          <h2 className="serif text-2xl">{data?.rooms.find((room) => room.id === selected.roomId)?.name} · {formatDisplayDate(selected.date)}</h2>
          {(() => {
            const { reservation, block } = cell(selected.roomId, selected.date);
            if (reservation) {
              return (
                <p className="mt-3">
                  {reservation.guest_name} · {reservation.confirmation_code} · {reservation.status.replace("_", " ")} · {reservation.check_in} to {reservation.check_out}
                </p>
              );
            }
            if (block) {
              return (
                <div className="mt-3 flex items-center gap-3">
                  <p>{block.reason}</p>
                  <button className="btn btn-ghost" type="button" onClick={() => unblock(block.id)}>Unblock</button>
                </div>
              );
            }
            return (
              <div className="mt-4 flex flex-wrap gap-3 items-end">
                <label className="field">
                  Guest name
                  <input value={guestName} onChange={(e) => setGuestName(e.target.value)} />
                </label>
                <button className="btn btn-primary" type="button" onClick={bookSelected}>Add 2-night booking</button>
                <button className="btn btn-ghost" type="button" onClick={blockSelected}>Block this night</button>
              </div>
            );
          })()}
        </div>
      ) : (
        <p className="muted mt-4">Click a free night to block it or add a manual booking. Occupied nights cannot be double-booked.</p>
      )}
    </main>
  );
}
