"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { GuestProfileFields, profilePayload } from "@/components/GuestProfileFields";
import { api } from "@/lib/client";
import { rememberBookingEmail } from "@/lib/guestSession";
import { addDays, todayISO } from "@/lib/dates";
import { money } from "@/lib/money";

type OverflowOption = {
  id: number;
  kind: string;
  name: string;
  city: string;
  country: string;
  summary: string;
  nightly_rate: number;
  photo: string;
  property_slug: string | null;
};

function OverflowInner() {
  const params = useSearchParams();
  const router = useRouter();
  const checkIn = params.get("checkIn") || todayISO();
  const checkOut = params.get("checkOut") || addDays(todayISO(), 3);
  const guests = params.get("guests") || "2";
  const [options, setOptions] = useState<OverflowOption[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ options: OverflowOption[] }>(`/api/guest/overflow?checkIn=${checkIn}&checkOut=${checkOut}`)
      .then((data) => {
        setOptions(data.options);
        setSelected(data.options[0]?.id ?? null);
      })
      .catch((err: Error) => setError(err.message));
  }, [checkIn, checkOut]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    try {
      const data = await api<{ referral: { confirmation_code: string } }>("/api/guest/overflow", {
        method: "POST",
        body: JSON.stringify({
          ...profilePayload(form),
          inventoryId: selected,
          checkIn,
          checkOut,
          guests: Number(guests),
          notes: form.get("notes"),
        }),
      });
      rememberBookingEmail(String(form.get("guestEmail") || ""));
      router.push(`/booking/${data.referral.confirmation_code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the overflow referral");
    } finally {
      setSaving(false);
    }
  }

  const chosen = options.find((item) => item.id === selected);

  return (
    <main className="shell py-10">
      <p className="text-sm muted">Overflow availability</p>
      <h1 className="serif text-5xl mt-2">Partner stays when Orlando is full</h1>
      <p className="muted mt-3 max-w-2xl">
        The two Orlando sucursal rooms are taken for {checkIn} → {checkOut}. Los Ceibos can route the stay to the Tarija boutique hotel or an authorized network home.
      </p>

      <div className="grid-cards mt-8">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setSelected(option.id)}
            className={`card overflow-hidden text-left ${selected === option.id ? "ring-2 ring-olive" : ""}`}
          >
            <div className="relative h-44">
              <Image src={option.photo || "/images/hotel-lobby.jpg"} alt={option.name} fill sizes="(max-width: 768px) 100vw, 360px" className="object-cover" />
            </div>
            <div className="p-5">
              <p className="text-xs muted">{option.city}, {option.country}</p>
              <h2 className="serif text-2xl mt-1">{option.name}</h2>
              <p className="muted text-sm mt-2 leading-6">{option.summary}</p>
              <p className="mt-3">{money(option.nightly_rate)} / night</p>
            </div>
          </button>
        ))}
      </div>

      {chosen?.kind === "network_home" && chosen.property_slug ? (
        <div className="card mt-8 p-6">
          <h2 className="serif text-3xl">Book {chosen.name} directly</h2>
          <p className="muted mt-2">Authorized network homes use the same stay PIN and cleaning dispatch as the Orlando sucursal.</p>
          <Link
            className="btn btn-primary mt-4"
            href={`/stays/${chosen.property_slug}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
          >
            See open rooms
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="card mt-8 p-6 grid gap-4 md:grid-cols-2">
          <h2 className="serif text-3xl md:col-span-2">Refer this stay to {chosen?.name || "a partner"}</h2>
          <GuestProfileFields />
          <label className="field md:col-span-2">Notes<textarea name="notes" rows={3} maxLength={500} /></label>
          {error ? <p className="md:col-span-2 text-[#8d2f2f]">{error}</p> : null}
          <button className="btn btn-primary" disabled={saving || !selected} type="submit">
            {saving ? "Sending referral…" : "Send overflow referral"}
          </button>
        </form>
      )}
    </main>
  );
}

export default function OverflowPage() {
  return (
    <Suspense fallback={<main className="shell py-16">Checking partner availability…</main>}>
      <OverflowInner />
    </Suspense>
  );
}
