"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { SearchBar } from "@/components/SearchBar";
import { api } from "@/lib/client";
import { money } from "@/lib/money";
import type { Property, Room } from "@/lib/types";

type OverflowOption = {
  id: number;
  name: string;
  city: string;
  country: string;
  summary: string;
  nightly_rate: number;
};

type ListingResponse = {
  properties: Property[];
  results: { room: Room; rating: number | null; reviewCount: number }[];
  overflow?: OverflowOption[];
  orlandoFull?: boolean;
};

function StaysInner() {
  const params = useSearchParams();
  const [data, setData] = useState<ListingResponse | null>(null);
  const [error, setError] = useState("");
  const [property, setProperty] = useState(params.get("property") || "");
  const [roomType, setRoomType] = useState(params.get("roomType") || "");
  const [minPrice, setMinPrice] = useState(params.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(params.get("maxPrice") || "");
  const [amenity, setAmenity] = useState(params.get("amenities") || "");

  const query = useMemo(() => {
    const next = new URLSearchParams();
    for (const key of ["checkIn", "checkOut", "guests"]) {
      const value = params.get(key);
      if (value) next.set(key, value);
    }
    if (property) next.set("property", property);
    if (roomType) next.set("roomType", roomType);
    if (minPrice) next.set("minPrice", minPrice);
    if (maxPrice) next.set("maxPrice", maxPrice);
    if (amenity) next.set("amenities", amenity);
    return next.toString();
  }, [params, property, roomType, minPrice, maxPrice, amenity]);

  useEffect(() => {
    api<ListingResponse>(`/api/guest/listings?${query}`)
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, [query]);

  const amenities = ["Private bath", "Garden view", "Workspace", "Air conditioning", "Courtyard access"];

  return (
    <main className="shell py-10">
      <p className="text-sm muted">Guest storefront</p>
      <h1 className="serif text-5xl mt-2">Find a room</h1>
      <div className="mt-6">
        <SearchBar
          initial={{
            checkIn: params.get("checkIn") || undefined,
            checkOut: params.get("checkOut") || undefined,
            guests: params.get("guests") || undefined,
          }}
        />
      </div>

      <div className="card mt-6 p-4 grid gap-3 md:grid-cols-5">
        <label className="field">
          Property
          <select value={property} onChange={(e) => setProperty(e.target.value)}>
            <option value="">All properties</option>
            {data?.properties.map((item) => (
              <option key={item.id} value={item.slug}>{item.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Room type
          <select value={roomType} onChange={(e) => setRoomType(e.target.value)}>
            <option value="">Any type</option>
            <option value="suite">Suite</option>
            <option value="private_room">Private room</option>
            <option value="entire_home">Entire home</option>
          </select>
        </label>
        <label className="field">
          Min price
          <input type="number" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="0" />
        </label>
        <label className="field">
          Max price
          <input type="number" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="400" />
        </label>
        <label className="field">
          Amenity
          <select value={amenity} onChange={(e) => setAmenity(e.target.value)}>
            <option value="">Any amenity</option>
            {amenities.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>

      {error ? <p className="mt-6 text-[#8d2f2f]">{error}</p> : null}
      <div className="grid-cards mt-8">
        {data?.results.map(({ room, rating, reviewCount }) => (
          <Link
            key={room.id}
            href={`/stays/${room.property_slug}/${room.slug}?checkIn=${params.get("checkIn") || ""}&checkOut=${params.get("checkOut") || ""}&guests=${params.get("guests") || "2"}`}
            className="card overflow-hidden"
          >
            <div className="relative h-52">
              <Image src={room.photos[0]} alt={room.name} fill priority={room.id === data?.results[0]?.room.id} sizes="(max-width: 768px) 100vw, 360px" className="object-cover" />
            </div>
            <div className="p-5">
              <p className="text-xs muted">{room.property_name} · {room.city}</p>
              <h2 className="serif text-2xl mt-1">{room.name}</h2>
              <p className="muted text-sm mt-2">{room.bed_setup} · sleeps {room.max_guests}</p>
              <div className="mt-4 flex items-center justify-between">
                <span>{money(room.base_rate)} / night</span>
                <span className="text-sm muted">{rating ? `${rating.toFixed(1)} (${reviewCount})` : "New"}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
      {data && data.results.length === 0 ? (
        <p className="card mt-8 p-8 muted">No open rooms match those dates and filters. Try a shorter stay or another room type.</p>
      ) : null}
      {data?.orlandoFull || (data?.overflow && data.overflow.length > 0 && data.results.length === 0) ? (
        <section className="card mt-8 p-6">
          <p className="text-sm muted">Overflow availability</p>
          <h2 className="serif text-3xl mt-1">Orlando is full for these dates</h2>
          <p className="muted mt-2">Los Ceibos can route the stay to the Tarija boutique hotel or an authorized network home.</p>
          <div className="mt-4 space-y-2">
            {(data.overflow ?? []).map((option) => (
              <p key={option.id}>{option.name} · {option.city}, {option.country} · {money(option.nightly_rate)} / night</p>
            ))}
          </div>
          <Link
            className="btn btn-primary mt-4"
            href={`/overflow?checkIn=${params.get("checkIn") || ""}&checkOut=${params.get("checkOut") || ""}&guests=${params.get("guests") || "2"}`}
          >
            See overflow options
          </Link>
        </section>
      ) : null}
    </main>
  );
}

export default function StaysPage() {
  return (
    <Suspense fallback={<main className="shell py-10">Loading stays…</main>}>
      <StaysInner />
    </Suspense>
  );
}
