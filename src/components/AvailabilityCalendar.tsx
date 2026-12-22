"use client";

import { useMemo, useState } from "react";
import { addDays, monthLabel, parseISODate, todayISO } from "@/lib/dates";

type Range = { start: string; end: string; kind: string };

export function AvailabilityCalendar({
  ranges,
  checkIn,
  checkOut,
  onChange,
}: {
  ranges: Range[];
  checkIn: string;
  checkOut: string;
  onChange: (checkIn: string, checkOut: string) => void;
}) {
  const [cursor, setCursor] = useState(todayISO().slice(0, 8) + "01");
  const days = useMemo(() => {
    const start = parseISODate(cursor);
    const firstWeekday = start.getUTCDay();
    const cells: (string | null)[] = Array.from({ length: firstWeekday }, () => null);
    let day = cursor;
    const month = cursor.slice(0, 7);
    while (day.slice(0, 7) === month) {
      cells.push(day);
      day = addDays(day, 1);
    }
    return cells;
  }, [cursor]);

  function occupied(day: string) {
    return ranges.some((range) => day >= range.start && day < range.end);
  }

  function pick(day: string) {
    if (day < todayISO() || occupied(day)) return;
    if (!checkIn || (checkIn && checkOut) || day <= checkIn) {
      onChange(day, "");
      return;
    }
    let probe = checkIn;
    while (probe < day) {
      if (occupied(probe)) return;
      probe = addDays(probe, 1);
    }
    onChange(checkIn, day);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button className="btn btn-ghost text-sm" type="button" onClick={() => setCursor(addDays(cursor, -1).slice(0, 8) + "01")}>
          Previous
        </button>
        <p className="serif text-xl">{monthLabel(cursor)}</p>
        <button
          className="btn btn-ghost text-sm"
          type="button"
          onClick={() => {
            const next = addDays(cursor, 32);
            setCursor(next.slice(0, 8) + "01");
          }}
        >
          Next
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs muted mb-1">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((label) => <span key={label}>{label}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((day, index) => {
          if (!day) return <span key={`empty-${index}`} />;
          const taken = occupied(day);
          const selected = day === checkIn || day === checkOut || (checkIn && checkOut && day > checkIn && day < checkOut);
          const past = day < todayISO();
          return (
            <button
              key={day}
              type="button"
              onClick={() => pick(day)}
              disabled={taken || past}
              className={`h-10 rounded-xl text-sm ${
                selected ? "bg-terracotta text-white" : taken || past ? "bg-[#ece6dc] text-[#a3988b]" : "bg-white border border-line"
              }`}
            >
              {Number(day.slice(8))}
            </button>
          );
        })}
      </div>
      <p className="text-xs muted mt-3">Grey dates are booked or blocked. Checkout day can be the next guest’s arrival.</p>
    </div>
  );
}
