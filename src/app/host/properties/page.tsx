"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/client";
import type { Property, Room } from "@/lib/types";

export default function HostPropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ properties: Property[]; rooms: Room[] }>("/api/host/properties");
    setProperties(data.properties);
    setRooms(data.rooms);
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  async function addProperty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await api("/api/host/properties", {
        method: "POST",
        body: JSON.stringify({
          name: form.get("name"),
          property_type: form.get("property_type"),
          city: form.get("city"),
          region: form.get("region"),
          tagline: form.get("tagline"),
        }),
      });
      event.currentTarget.reset();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add property");
    }
  }

  async function addRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await api("/api/host/rooms", {
        method: "POST",
        body: JSON.stringify({
          property_id: Number(form.get("property_id")),
          name: form.get("name"),
          room_type: form.get("room_type"),
          status: form.get("status"),
          base_rate: Number(form.get("base_rate")),
        }),
      });
      event.currentTarget.reset();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add room");
    }
  }

  return (
    <main className="shell py-10">
      <p className="text-sm muted">Portfolio</p>
      <h1 className="serif text-5xl mt-2">Houses and rooms</h1>
      {error ? <p className="mt-4 text-[#8d2f2f]">{error}</p> : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <form onSubmit={addProperty} className="card p-6 grid gap-3">
          <h2 className="serif text-2xl">Add a property</h2>
          <label className="field">Name<input name="name" required /></label>
          <label className="field">Type
            <select name="property_type" defaultValue="house">
              <option value="house">House</option>
              <option value="apartment">Apartment</option>
              <option value="boutique">Boutique stay</option>
            </select>
          </label>
          <label className="field">City<input name="city" /></label>
          <label className="field">Region<input name="region" /></label>
          <label className="field">Tagline<input name="tagline" /></label>
          <button className="btn btn-primary" type="submit">Save property</button>
        </form>
        <form onSubmit={addRoom} className="card p-6 grid gap-3">
          <h2 className="serif text-2xl">Add a room</h2>
          <label className="field">Property
            <select name="property_id" required>
              {properties.map((property) => <option key={property.id} value={property.id}>{property.name}</option>)}
            </select>
          </label>
          <label className="field">Room name<input name="name" required /></label>
          <label className="field">Type
            <select name="room_type" defaultValue="private_room">
              <option value="private_room">Private room</option>
              <option value="suite">Suite</option>
              <option value="entire_home">Entire home</option>
            </select>
          </label>
          <label className="field">Status
            <select name="status" defaultValue="owner">
              <option value="active">Active</option>
              <option value="renovation">In renovation</option>
              <option value="owner">Owner / upcoming</option>
            </select>
          </label>
          <label className="field">Base rate<input name="base_rate" type="number" defaultValue={140} /></label>
          <button className="btn btn-primary" type="submit">Save room</button>
        </form>
      </div>

      <div className="mt-10 space-y-6">
        {properties.map((property) => (
          <section key={property.id} className="card p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="serif text-3xl">{property.name}</h2>
                <p className="muted">{property.city} {property.region}</p>
              </div>
              <Link href={`/host/properties/${property.id}`} className="btn btn-ghost">Edit property</Link>
            </div>
            <div className="mt-4 space-y-2">
              {rooms.filter((room) => room.property_id === property.id).map((room) => (
                <Link key={room.id} href={`/host/rooms/${room.id}`} className="flex items-center justify-between border-t border-line py-3">
                  <span>{room.name}</span>
                  <StatusPill value={room.status} />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
