"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AvailabilityCalendar } from "@/components/AvailabilityCalendar";
import { api } from "@/lib/client";
import { addDays, todayISO } from "@/lib/dates";
import { money } from "@/lib/money";
import type { Property, Quote, Review, Room, SeasonalRate } from "@/lib/types";

function RoomInner() {
  const { propertySlug, roomSlug } = useParams<{ propertySlug: string; roomSlug: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const [room, setRoom] = useState<Room | null>(null);
  const [property, setProperty] = useState<Property | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [seasonal, setSeasonal] = useState<SeasonalRate[]>([]);
  const [ranges, setRanges] = useState<{ start: string; end: string; kind: string }[]>([]);
  const [checkIn, setCheckIn] = useState(params.get("checkIn") || todayISO());
  const [checkOut, setCheckOut] = useState(params.get("checkOut") || addDays(todayISO(), 3));
  const [guests, setGuests] = useState(Number(params.get("guests") || 2));
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{
      room: Room;
      property: Property;
      reviews: Review[];
      seasonal: SeasonalRate[];
      ranges: { start: string; end: string; kind: string }[];
    }>(`/api/guest/rooms/${propertySlug}/${roomSlug}`)
      .then((data) => {
        setRoom(data.room);
        setProperty(data.property);
        setReviews(data.reviews);
        setSeasonal(data.seasonal);
        setRanges(data.ranges);
      })
      .catch((err: Error) => setError(err.message));
  }, [propertySlug, roomSlug]);

  useEffect(() => {
    if (!room || !checkIn || !checkOut || checkOut <= checkIn) {
      setQuote(null);
      return;
    }
    api<{ quote: Quote }>("/api/guest/quote", {
      method: "POST",
      body: JSON.stringify({ roomId: room.id, checkIn, checkOut }),
    })
      .then((data) => setQuote(data.quote))
      .catch((err: Error) => setError(err.message));
  }, [room, checkIn, checkOut]);

  if (error && !room) return <main className="shell py-16">{error}</main>;
  if (!room || !property) return <main className="shell py-16">Loading the room…</main>;

  const rating = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : null;

  return (
    <main className="shell py-10">
      <p className="text-sm muted">{property.name}</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <h1 className="serif text-5xl">{room.name}</h1>
        <p>{rating ? `${rating.toFixed(1)} · ${reviews.length} reviews` : "New listing"}</p>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <div className="relative md:col-span-2 min-h-80 rounded-[22px] overflow-hidden">
          <Image src={room.photos[0]} alt={room.name} fill priority sizes="(max-width: 768px) 100vw, 760px" className="object-cover" />
        </div>
        <div className="grid gap-3">
          {room.photos.slice(1, 3).map((photo) => (
            <div key={photo} className="relative min-h-36 rounded-[22px] overflow-hidden">
              <Image src={photo} alt="" fill priority sizes="(max-width: 768px) 100vw, 360px" className="object-cover" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_0.9fr]">
        <div>
          <p className="text-lg">{room.bed_setup} · {room.bedrooms} bedroom · {room.bathrooms} bath · sleeps {room.max_guests}</p>
          <p className="mt-4 muted leading-8">{room.description}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {room.amenities.map((item) => <span key={item} className="pill bg-olive-soft text-olive">{item}</span>)}
          </div>
          <h2 className="serif text-3xl mt-10">Availability</h2>
          <div className="card mt-4 p-5">
            <AvailabilityCalendar
              ranges={ranges}
              checkIn={checkIn}
              checkOut={checkOut}
              onChange={(nextIn, nextOut) => {
                setCheckIn(nextIn);
                setCheckOut(nextOut);
              }}
            />
          </div>
          <h2 className="serif text-3xl mt-10">House rules</h2>
          <ul className="mt-3 space-y-2 muted">
            {property.house_rules.map((rule) => <li key={rule}>{rule}</li>)}
          </ul>
          <h2 className="serif text-3xl mt-10">Reviews</h2>
          <div className="mt-4 space-y-4">
            {reviews.map((review) => (
              <article key={review.id} className="card p-5">
                <div className="flex justify-between gap-3">
                  <strong>{review.guest_name}</strong>
                  <span>{review.rating} / 5</span>
                </div>
                <p className="text-sm muted mt-1">{review.stay_label}</p>
                <p className="mt-3 leading-7">{review.comment}</p>
              </article>
            ))}
          </div>
        </div>

        <aside className="card p-6 h-fit lg:sticky lg:top-24">
          <p className="serif text-3xl">{money(room.base_rate)} <span className="text-base muted">weekday</span></p>
          <p className="muted mt-1">{money(room.weekend_rate)} weekend · {room.min_nights} night minimum</p>
          {seasonal[0] ? <p className="text-sm mt-2">Seasonal rates apply in {seasonal[0].name.toLowerCase()}.</p> : null}
          <div className="mt-5 grid gap-3">
            <label className="field">Check-in<input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} /></label>
            <label className="field">Check-out<input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} /></label>
            <label className="field">Guests<input type="number" min={1} max={room.max_guests} value={guests} onChange={(e) => setGuests(Number(e.target.value))} /></label>
          </div>
          {quote ? (
            <div className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between"><span>{quote.nights} nights</span><span>{money(quote.nightlySubtotal)}</span></div>
              {quote.discountAmount ? <div className="flex justify-between"><span>Stay discount {quote.discountPercent}%</span><span>-{money(quote.discountAmount)}</span></div> : null}
              <div className="flex justify-between"><span>Cleaning fee</span><span>{money(quote.cleaningFee)}</span></div>
              <div className="flex justify-between font-semibold text-base pt-2 border-t border-line"><span>Total</span><span>{money(quote.total)}</span></div>
            </div>
          ) : (
            <p className="mt-5 text-sm muted">Choose a free check-in and check-out to see the live total.</p>
          )}
          {error ? <p className="mt-3 text-sm text-[#8d2f2f]">{error}</p> : null}
          {room.status !== "active" ? (
            <p className="mt-5 muted">This room is not open for booking.</p>
          ) : (
            <button
              className="btn btn-primary w-full mt-5"
              type="button"
              disabled={!quote || quote.nights < room.min_nights}
              onClick={() => router.push(`/checkout?roomId=${room.id}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`)}
            >
              Reserve
            </button>
          )}
          <Link href={`/stays/${property.slug}`} className="btn btn-ghost w-full mt-3">Back to the house</Link>
        </aside>
      </div>
    </main>
  );
}

export default function RoomPage() {
  return (
    <Suspense fallback={<main className="shell py-16">Loading the room…</main>}>
      <RoomInner />
    </Suspense>
  );
}
