"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SearchBar } from "@/components/SearchBar";
import { api } from "@/lib/client";
import { useLocale } from "@/lib/i18n";
import { money } from "@/lib/money";
import type { Room } from "@/lib/types";

export default function HomePage() {
  const { t, locale } = useLocale();
  const [rooms, setRooms] = useState<Room[]>([]);

  useEffect(() => {
    api<{ rooms: Room[] }>("/api/guest/meta").then((data) => setRooms(data.rooms)).catch(() => undefined);
  }, []);

  return (
    <main>
      <section className="relative min-h-[72vh] overflow-hidden">
        <Image src="/images/orlando-home.jpg" alt="Los Ceibos Orlando Sucursal" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1c140e]/80 via-[#1c140e]/25 to-transparent" />
        <div className="shell relative z-10 flex min-h-[72vh] flex-col justify-end pb-10 pt-24 text-white">
          <p className="text-sm tracking-[0.18em] uppercase text-white/80">{t("heroKicker")}</p>
          <h1 className="serif mt-3 max-w-3xl text-5xl leading-[1.05] md:text-7xl">{t("heroTitle")}</h1>
          <p className="mt-4 max-w-xl text-lg text-white/85">{t("heroCopy")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/stays/los-ceibos-orlando" className="btn btn-primary">{t("seeStays")}</Link>
            <Link href="/bolivia" className="btn btn-on-dark">{t("bookTour")}</Link>
          </div>
        </div>
      </section>

      <section className="shell -mt-10 relative z-20">
        <SearchBar />
      </section>

      <section className="shell mt-16">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-sm muted">{t("openRooms")}</p>
            <h2 className="serif text-4xl">{t("readyNow")}</h2>
          </div>
          <Link href="/stays" className="btn btn-ghost">{t("seeStays")}</Link>
        </div>
        <div className="grid-cards">
          {rooms.map((room) => (
            <Link key={room.id} href={`/stays/${room.property_slug}/${room.slug}`} className="card overflow-hidden">
              <div className="relative h-56">
                <Image src={room.photos[0]} alt={room.name} fill sizes="(max-width: 768px) 100vw, 360px" className="object-cover" />
              </div>
              <div className="p-5">
                <h3 className="serif text-2xl">{room.name}</h3>
                <p className="muted mt-2 text-sm">{room.bed_setup} · {room.bathrooms} bath · sleeps {room.max_guests}</p>
                <p className="mt-4 font-medium">{money(room.base_rate)} <span className="muted font-normal">/ night</span></p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="shell mt-16 grid gap-6 lg:grid-cols-2">
        <Link href="/bolivia" className="card overflow-hidden">
          <div className="relative h-64">
            <Image src="/images/tarija-vineyard.jpg" alt="Tarija vineyards" fill sizes="(max-width: 768px) 100vw, 560px" className="object-cover" />
          </div>
          <div className="p-6">
            <p className="text-sm muted">{locale === "es" ? "Huéspedes de EE. UU. hacia Bolivia" : "US guests to Bolivia"}</p>
            <h2 className="serif text-3xl mt-2">{t("tourTitle")}</h2>
            <p className="muted mt-3">{t("tourPrice")}</p>
          </div>
        </Link>
        <Link href="/explore" className="card overflow-hidden">
          <div className="relative h-64">
            <Image src="/images/altiplano.jpg" alt="Andean highlands" fill sizes="(max-width: 768px) 100vw, 560px" className="object-cover" />
          </div>
          <div className="p-6">
            <p className="text-sm muted">{t("explore")}</p>
            <h2 className="serif text-3xl mt-2">{locale === "es" ? "Viñedos, altiplano y cocina" : "Vineyards, altiplano, and cuisine"}</h2>
            <p className="muted mt-3">{locale === "es" ? "Artículos que llevan directo a la reserva del tour." : "Editorial cards that lead straight into the tour booking flow."}</p>
          </div>
        </Link>
      </section>

      <section className="shell mt-6">
        <Link href="/list-your-home" className="card block p-6">
          <p className="text-sm muted">{locale === "es" ? "Red de anfitriones" : "Authorized host network"}</p>
          <h2 className="serif text-3xl mt-2">{locale === "es" ? "Publica tu casa cuando esté autorizada" : "List your home on your own schedule"}</h2>
          <p className="muted mt-3">{locale === "es" ? "Los propietarios autorizados usan el mismo PIN y la misma limpieza que la sucursal de Orlando." : "Approved homes join the same PIN and cleaning automation as the Orlando sucursal."}</p>
        </Link>
      </section>
    </main>
  );
}
