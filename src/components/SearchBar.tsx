"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { addDays, todayISO } from "@/lib/dates";
import { useLocale } from "@/lib/i18n";

export function SearchBar({
  initial,
}: {
  initial?: { checkIn?: string; checkOut?: string; guests?: string };
}) {
  const router = useRouter();
  const { t } = useLocale();
  const [checkIn, setCheckIn] = useState(initial?.checkIn || todayISO());
  const [checkOut, setCheckOut] = useState(initial?.checkOut || addDays(todayISO(), 3));
  const [guests, setGuests] = useState(initial?.guests || "2");

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams({ checkIn, checkOut, guests });
    router.push(`/stays?${params.toString()}`);
  }

  return (
    <form onSubmit={onSubmit} className="card p-4 grid gap-3 md:grid-cols-[1fr_1fr_120px_auto] items-end">
      <label className="field">
        {t("checkIn")}
        <input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} required />
      </label>
      <label className="field">
        {t("checkOut")}
        <input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} required />
      </label>
      <label className="field">
        {t("guests")}
        <input type="number" min={1} max={8} value={guests} onChange={(e) => setGuests(e.target.value)} />
      </label>
      <button className="btn btn-primary h-[46px]" type="submit">
        {t("search")}
      </button>
    </form>
  );
}
