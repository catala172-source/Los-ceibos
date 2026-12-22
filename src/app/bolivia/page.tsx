"use client";

import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { addDays, todayISO } from "@/lib/dates";
import { useLocale } from "@/lib/i18n";
import { money } from "@/lib/money";
import { GuestProfileFields, profilePayload } from "@/components/GuestProfileFields";

type Tour = {
  name: string;
  name_es: string;
  summary: string;
  summary_es: string;
  price_per_guest: number;
};

const DAYS = {
  en: [
    ["Day 1", "Arrive in Tarija and settle into Los Ceibos, the 5-star partner hotel."],
    ["Day 2", "High-altitude vineyards above the valley, with a hosted tasting."],
    ["Day 3", "Tarija table: Bolivian cuisine, market flavors, and a slow evening at the hotel."],
    ["Day 4", "Valley landscapes and partner stays around Los Ceibos."],
    ["Day 5", "Altiplano day: wide light and high air, then departure. Flights are not included."],
  ],
  es: [
    ["Día 1", "Llegada a Tarija y check-in en Los Ceibos, el hotel socio 5 estrellas."],
    ["Día 2", "Viñedos de altura sobre el valle, con cata."],
    ["Día 3", "Mesa tarijeña: cocina boliviana y una noche tranquila en el hotel."],
    ["Día 4", "Paisajes del valle y estadías socias alrededor de Los Ceibos."],
    ["Día 5", "Día de Altiplano y salida. Los vuelos no están incluidos."],
  ],
};

export default function BoliviaTourPage() {
  const { locale, t } = useLocale();
  const [tour, setTour] = useState<Tour | null>(null);
  const [group, setGroup] = useState(2);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ tour: Tour }>("/api/guest/tour").then((data) => setTour(data.tour)).catch((err: Error) => setError(err.message));
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    try {
      const data = await api<{ reservation: { confirmation_code: string } }>("/api/guest/tour", {
        method: "POST",
        body: JSON.stringify({
          ...profilePayload(form),
          startDate: form.get("startDate"),
          groupSize: group,
          notes: form.get("notes"),
        }),
      });
      setCode(data.reservation.confirmation_code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reserve");
    }
  }

  return (
    <main className="shell py-10">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="relative md:col-span-2 min-h-72 rounded-[22px] overflow-hidden">
          <Image src="/images/hotel-lobby.jpg" alt="Partner hotel stay" fill priority sizes="(max-width: 768px) 100vw, 760px" className="object-cover" />
        </div>
        <div className="relative min-h-72 rounded-[22px] overflow-hidden">
          <Image src="/images/tarija-vineyard.jpg" alt="Tarija vineyards" fill priority sizes="(max-width: 768px) 100vw, 380px" className="object-cover" />
        </div>
      </div>
      <p className="text-sm muted mt-8">{locale === "es" ? "Huéspedes de EE. UU. hacia Bolivia" : "US guests → Bolivia"}</p>
      <h1 className="serif text-5xl mt-2">{tour ? (locale === "es" ? tour.name_es : tour.name) : t("tourTitle")}</h1>
      <p className="mt-4 text-lg max-w-3xl">{tour ? (locale === "es" ? tour.summary_es : tour.summary) : t("tourPrice")}</p>
      <p className="mt-2 font-medium">{tour ? `${money(tour.price_per_guest)} · ${t("tourPrice")}` : t("tourPrice")}</p>

      <div className="mt-8 grid gap-4">
        {DAYS[locale].map(([day, copy]) => (
          <article key={day} className="card p-5">
            <h2 className="serif text-2xl">{day}</h2>
            <p className="muted mt-2 leading-7">{copy}</p>
          </article>
        ))}
      </div>

      <form onSubmit={onSubmit} className="card mt-8 p-6 grid gap-3 md:grid-cols-2">
        <h2 className="serif text-3xl md:col-span-2">{t("reserveTour")}</h2>
        <GuestProfileFields defaultOrigin="us" />
        <label className="field">{t("startDate")}<input name="startDate" type="date" defaultValue={addDays(todayISO(), 21)} required /></label>
        <label className="field">{t("group")}
          <input type="number" min={1} max={8} value={group} onChange={(e) => setGroup(Number(e.target.value))} />
        </label>
        <label className="field md:col-span-2">Notes<textarea name="notes" rows={3} /></label>
        <p className="md:col-span-2">Total {money((tour?.price_per_guest ?? 5000) * group)} · {t("tourPrice")}</p>
        <button className="btn btn-primary" type="submit">{t("reserveTour")}</button>
        {code ? <p className="md:col-span-2">Confirmation {code}. Look it up under My booking.</p> : null}
        {error ? <p className="md:col-span-2 text-[#8d2f2f]">{error}</p> : null}
      </form>
    </main>
  );
}
