"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { money } from "@/lib/money";
import type { Room, SeasonalRate } from "@/lib/types";

export default function PricingPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [seasonal, setSeasonal] = useState<SeasonalRate[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const data = await api<{ rooms: Room[]; seasonal: SeasonalRate[] }>("/api/host/pricing");
    setRooms(data.rooms);
    setSeasonal(data.seasonal);
  }

  useEffect(() => {
    load().catch((err: Error) => setMessage(err.message));
  }, []);

  async function saveRoom(room: Room, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api(`/api/host/rooms/${room.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        base_rate: Number(form.get("base_rate")),
        weekend_rate: Number(form.get("weekend_rate")),
        cleaning_fee: Number(form.get("cleaning_fee")),
        min_nights: Number(form.get("min_nights")),
        stay_discount_nights: Number(form.get("stay_discount_nights")),
        stay_discount_percent: Number(form.get("stay_discount_percent")),
        weekly_discount_percent: Number(form.get("weekly_discount_percent")),
      }),
    });
    setMessage(`${room.name} pricing saved.`);
    await load();
  }

  async function addSeason(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api("/api/host/seasonal", {
      method: "POST",
      body: JSON.stringify({
        room_id: Number(form.get("room_id")),
        name: form.get("name"),
        start_date: form.get("start_date"),
        end_date: form.get("end_date"),
        nightly_rate: Number(form.get("nightly_rate")),
        weekend_rate: Number(form.get("weekend_rate")),
      }),
    });
    event.currentTarget.reset();
    await load();
  }

  return (
    <main className="shell py-10">
      <p className="text-sm muted">Rates and stay rules</p>
      <h1 className="serif text-5xl mt-2">Dynamic pricing</h1>
      {message ? <p className="mt-3 muted">{message}</p> : null}
      <div className="mt-8 space-y-4">
        {rooms.map((room) => (
          <form key={room.id} onSubmit={(event) => saveRoom(room, event)} className="card p-5 grid gap-3 md:grid-cols-4">
            <div className="md:col-span-4 flex items-center justify-between">
              <h2 className="serif text-2xl">{room.name}</h2>
              <Link href={`/host/rooms/${room.id}`} className="text-sm">Full room editor</Link>
            </div>
            <label className="field">Base rate<input name="base_rate" type="number" defaultValue={room.base_rate} /></label>
            <label className="field">Weekend rate<input name="weekend_rate" type="number" defaultValue={room.weekend_rate} /></label>
            <label className="field">Cleaning fee<input name="cleaning_fee" type="number" defaultValue={room.cleaning_fee} /></label>
            <label className="field">Min nights<input name="min_nights" type="number" defaultValue={room.min_nights} /></label>
            <label className="field">Discount after nights<input name="stay_discount_nights" type="number" defaultValue={room.stay_discount_nights} /></label>
            <label className="field">Stay discount %<input name="stay_discount_percent" type="number" defaultValue={room.stay_discount_percent} /></label>
            <label className="field">Weekly discount %<input name="weekly_discount_percent" type="number" defaultValue={room.weekly_discount_percent} /></label>
            <button className="btn btn-primary" type="submit">Save rates</button>
          </form>
        ))}
      </div>

      <form onSubmit={addSeason} className="card mt-8 p-6 grid gap-3 md:grid-cols-3">
        <h2 className="serif text-2xl md:col-span-3">Add a seasonal window</h2>
        <label className="field">Room
          <select name="room_id">{rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}</select>
        </label>
        <label className="field">Name<input name="name" defaultValue="High season" /></label>
        <label className="field">Nightly rate<input name="nightly_rate" type="number" required /></label>
        <label className="field">Weekend rate<input name="weekend_rate" type="number" required /></label>
        <label className="field">Start<input name="start_date" type="date" required /></label>
        <label className="field">End<input name="end_date" type="date" required /></label>
        <button className="btn btn-olive" type="submit">Add season</button>
      </form>

      <div className="mt-6 space-y-2">
        {seasonal.map((rate) => (
          <div key={rate.id} className="card p-4 flex items-center justify-between gap-3">
            <p>{rooms.find((room) => room.id === rate.room_id)?.name} · {rate.name} · {rate.start_date} to {rate.end_date} · {money(rate.nightly_rate)}</p>
            <button
              className="btn btn-ghost text-sm"
              type="button"
              onClick={async () => {
                await api(`/api/host/seasonal/${rate.id}`, { method: "DELETE" });
                await load();
              }}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
