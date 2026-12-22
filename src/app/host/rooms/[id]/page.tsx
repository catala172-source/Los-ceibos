"use client";

import { useParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/client";
import { money } from "@/lib/money";
import type { Room, SeasonalRate, UpgradeTask } from "@/lib/types";

export default function EditRoomPage() {
  const { id } = useParams<{ id: string }>();
  const [room, setRoom] = useState<Room | null>(null);
  const [tasks, setTasks] = useState<UpgradeTask[]>([]);
  const [seasonal, setSeasonal] = useState<SeasonalRate[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const data = await api<{ room: Room; tasks: UpgradeTask[]; seasonal: SeasonalRate[] }>(`/api/host/rooms/${id}`);
    setRoom(data.room);
    setTasks(data.tasks);
    setSeasonal(data.seasonal);
  }

  useEffect(() => {
    load().catch((err: Error) => setMessage(err.message));
  }, [id]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!room) return;
    const form = new FormData(event.currentTarget);
    const data = await api<{ room: Room }>(`/api/host/rooms/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        name: form.get("name"),
        status: form.get("status"),
        room_type: form.get("room_type"),
        description: form.get("description"),
        bed_setup: form.get("bed_setup"),
        bathrooms: Number(form.get("bathrooms")),
        max_guests: Number(form.get("max_guests")),
        photos: String(form.get("photos") || "").split("\n").map((item) => item.trim()).filter(Boolean),
        amenities: String(form.get("amenities") || "").split(",").map((item) => item.trim()).filter(Boolean),
        base_rate: Number(form.get("base_rate")),
        weekend_rate: Number(form.get("weekend_rate")),
        cleaning_fee: Number(form.get("cleaning_fee")),
        min_nights: Number(form.get("min_nights")),
        stay_discount_percent: Number(form.get("stay_discount_percent")),
        weekly_discount_percent: Number(form.get("weekly_discount_percent")),
        instant_book: form.get("instant_book") === "on",
        check_in_instructions: form.get("check_in_instructions"),
        upgrade_budget: Number(form.get("upgrade_budget")),
      }),
    });
    setRoom(data.room);
    setMessage("Room saved. Active rooms appear on the guest storefront.");
  }

  async function toggleTask(task: UpgradeTask) {
    await api(`/api/host/upgrade-tasks/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ done: !task.done }),
    });
    await load();
  }

  if (!room) return <main className="shell py-16">{message || "Loading room…"}</main>;

  const spent = tasks.filter((task) => task.done).reduce((sum, task) => sum + task.cost, 0);

  return (
    <main className="shell py-10">
      <div className="flex items-center gap-3">
        <h1 className="serif text-4xl">{room.name}</h1>
        <StatusPill value={room.status} />
      </div>
      <form onSubmit={save} className="card mt-6 p-6 grid gap-3 md:grid-cols-2">
        <label className="field">Name<input name="name" defaultValue={room.name} /></label>
        <label className="field">Status
          <select name="status" defaultValue={room.status}>
            <option value="active">Active</option>
            <option value="renovation">In renovation</option>
            <option value="owner">Owner / upcoming</option>
            <option value="inactive">Inactive</option>
          </select>
        </label>
        <label className="field">Type<input name="room_type" defaultValue={room.room_type} /></label>
        <label className="field">Bed setup<input name="bed_setup" defaultValue={room.bed_setup} /></label>
        <label className="field">Baths<input name="bathrooms" type="number" step="0.5" defaultValue={room.bathrooms} /></label>
        <label className="field">Max guests<input name="max_guests" type="number" defaultValue={room.max_guests} /></label>
        <label className="field md:col-span-2">Description<textarea name="description" rows={4} defaultValue={room.description} /></label>
        <label className="field md:col-span-2">Photo paths<textarea name="photos" rows={3} defaultValue={room.photos.join("\n")} /></label>
        <label className="field md:col-span-2">Amenities<input name="amenities" defaultValue={room.amenities.join(", ")} /></label>
        <label className="field">Base rate<input name="base_rate" type="number" defaultValue={room.base_rate} /></label>
        <label className="field">Weekend rate<input name="weekend_rate" type="number" defaultValue={room.weekend_rate} /></label>
        <label className="field">Cleaning fee<input name="cleaning_fee" type="number" defaultValue={room.cleaning_fee} /></label>
        <label className="field">Minimum nights<input name="min_nights" type="number" defaultValue={room.min_nights} /></label>
        <label className="field">Stay discount %<input name="stay_discount_percent" type="number" defaultValue={room.stay_discount_percent} /></label>
        <label className="field">Weekly discount %<input name="weekly_discount_percent" type="number" defaultValue={room.weekly_discount_percent} /></label>
        <label className="field">Upgrade budget<input name="upgrade_budget" type="number" defaultValue={room.upgrade_budget} /></label>
        <label className="flex items-center gap-2 mt-6"><input name="instant_book" type="checkbox" defaultChecked={room.instant_book} /> Instant book</label>
        <label className="field md:col-span-2">Check-in instructions<textarea name="check_in_instructions" rows={3} defaultValue={room.check_in_instructions} /></label>
        <button className="btn btn-primary" type="submit">Save room</button>
        {message ? <p className="text-sm muted md:col-span-2">{message}</p> : null}
      </form>

      <section className="card mt-6 p-6">
        <h2 className="serif text-2xl">Upgrade checklist</h2>
        <p className="muted mt-2">Budget {money(room.upgrade_budget)} · spent {money(spent)}</p>
        <div className="mt-4 space-y-2">
          {tasks.map((task) => (
            <label key={task.id} className="flex items-center justify-between gap-3 border-t border-line py-3">
              <span className="flex items-center gap-3">
                <input type="checkbox" checked={task.done} onChange={() => toggleTask(task)} />
                {task.title}
              </span>
              <span>{money(task.cost)}</span>
            </label>
          ))}
        </div>
      </section>

      {seasonal.length ? (
        <section className="card mt-6 p-6">
          <h2 className="serif text-2xl">Seasonal windows</h2>
          {seasonal.map((rate) => (
            <p key={rate.id} className="mt-2">{rate.name}: {rate.start_date} to {rate.end_date} · {money(rate.nightly_rate)} / {money(rate.weekend_rate)} weekend</p>
          ))}
        </section>
      ) : null}
    </main>
  );
}
