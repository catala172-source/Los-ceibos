"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatDisplayDate } from "@/lib/dates";
import { money } from "@/lib/money";
import type { Quote, Reservation, Room } from "@/lib/types";
import { GuestProfileFields, profilePayload } from "@/components/GuestProfileFields";
import { rememberBookingEmail } from "@/lib/guestSession";

function CheckoutInner() {
  const params = useSearchParams();
  const router = useRouter();
  const roomId = Number(params.get("roomId"));
  const checkIn = params.get("checkIn") || "";
  const checkOut = params.get("checkOut") || "";
  const guests = Number(params.get("guests") || 2);
  const [room, setRoom] = useState<Room | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!roomId || !checkIn || !checkOut) return;
    Promise.all([
      api<{ rooms: Room[] }>("/api/guest/meta"),
      api<{ quote: Quote }>("/api/guest/quote", {
        method: "POST",
        body: JSON.stringify({ roomId, checkIn, checkOut }),
      }),
    ])
      .then(([meta, priced]) => {
        setRoom(meta.rooms.find((item) => item.id === roomId) ?? null);
        setQuote(priced.quote);
      })
      .catch((err: Error) => setError(err.message));
  }, [roomId, checkIn, checkOut]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    try {
      const data = await api<{ reservation: Reservation }>("/api/guest/reservations", {
        method: "POST",
        body: JSON.stringify({
          roomId,
          checkIn,
          checkOut,
          guests,
          ...profilePayload(form),
          specialRequests: form.get("specialRequests"),
        }),
      });
      rememberBookingEmail(String(form.get("guestEmail") || ""));
      router.push(`/booking/${data.reservation.confirmation_code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete the booking");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="shell py-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <form onSubmit={onSubmit} className="card p-6 md:p-8">
        <p className="text-sm muted">Checkout</p>
        <h1 className="serif text-4xl mt-2">Confirm your stay</h1>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <GuestProfileFields />
          <label className="field md:col-span-2">Notes for the host<textarea name="specialRequests" rows={4} maxLength={500} /></label>
        </div>
        {error ? <p className="mt-4 text-[#8d2f2f]">{error}</p> : null}
        <button className="btn btn-primary mt-6" disabled={saving || !quote} type="submit">
          {saving ? "Saving reservation…" : "Confirm reservation"}
        </button>
      </form>
      <aside className="card p-6 h-fit">
        <h2 className="serif text-3xl">{room?.name ?? "Your room"}</h2>
        <p className="muted mt-2">{room?.property_name}</p>
        <p className="mt-4">{formatDisplayDate(checkIn)} → {formatDisplayDate(checkOut)}</p>
        <p className="muted mt-1">{guests} guests</p>
        {quote ? (
          <div className="mt-5 space-y-2 text-sm">
            <div className="flex justify-between"><span>{quote.nights} nights</span><span>{money(quote.nightlySubtotal)}</span></div>
            {quote.discountAmount ? <div className="flex justify-between"><span>Discount</span><span>-{money(quote.discountAmount)}</span></div> : null}
            <div className="flex justify-between"><span>Cleaning</span><span>{money(quote.cleaningFee)}</span></div>
            <div className="flex justify-between font-semibold text-base pt-2 border-t border-line"><span>Total</span><span>{money(quote.total)}</span></div>
          </div>
        ) : null}
      </aside>
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<main className="shell py-16">Preparing checkout…</main>}>
      <CheckoutInner />
    </Suspense>
  );
}
