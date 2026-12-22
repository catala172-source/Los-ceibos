"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/client";
import { money } from "@/lib/money";
import type { Property, Room } from "@/lib/types";

export default function PropertyPage() {
  const { propertySlug } = useParams<{ propertySlug: string }>();
  const [property, setProperty] = useState<Property | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ property: Property; rooms: Room[] }>(`/api/guest/properties/${propertySlug}`)
      .then((data) => {
        setProperty(data.property);
        setRooms(data.rooms);
      })
      .catch((err: Error) => setError(err.message));
  }, [propertySlug]);

  if (error) return <main className="shell py-16">{error}</main>;
  if (!property) return <main className="shell py-16">Loading the house…</main>;

  return (
    <main className="shell py-10">
      <div className="grid gap-3 md:grid-cols-4 md:grid-rows-2 h-auto md:h-[460px]">
        <div className="relative md:col-span-2 md:row-span-2 min-h-64 rounded-[22px] overflow-hidden">
          <Image src={property.photos[0]} alt={property.name} fill priority sizes="(max-width: 768px) 100vw, 600px" className="object-cover" />
        </div>
        {property.photos.slice(1, 5).map((photo) => (
          <div key={photo} className="relative min-h-36 rounded-[22px] overflow-hidden hidden md:block">
            <Image src={photo} alt="" fill priority sizes="280px" className="object-cover" />
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_0.8fr]">
        <div>
          <p className="text-sm muted">{property.city}, {property.region}</p>
          <h1 className="serif text-5xl mt-2">{property.name}</h1>
          <p className="mt-4 text-lg leading-8">{property.tagline}</p>
          <p className="mt-4 muted leading-8">{property.description}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {property.amenities.map((item) => (
              <span key={item} className="pill bg-gold-soft text-[#7a5a2d]">{item}</span>
            ))}
          </div>
        </div>
        <aside className="card p-6 h-fit">
          <h2 className="serif text-2xl">House rules</h2>
          <ul className="mt-4 space-y-2 muted">
            {property.house_rules.map((rule) => <li key={rule}>{rule}</li>)}
          </ul>
        </aside>
      </div>

      <h2 className="serif text-3xl mt-12 mb-5">Rooms in this house</h2>
      <div className="grid-cards">
        {rooms.map((room) => (
          <div key={room.id} className="card overflow-hidden">
            <div className="relative h-48">
              <Image src={room.photos[0]} alt={room.name} fill sizes="(max-width: 768px) 100vw, 360px" className="object-cover" />
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="serif text-2xl">{room.name}</h3>
                <StatusPill value={room.status} />
              </div>
              <p className="muted text-sm mt-2">{room.bed_setup} · {room.bathrooms} bath</p>
              {room.status === "active" ? (
                <Link href={`/stays/${property.slug}/${room.slug}`} className="btn btn-primary mt-4">
                  From {money(room.base_rate)}
                </Link>
              ) : (
                <p className="mt-4 text-sm muted">Not open for guest booking yet.</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
