"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/lib/i18n";

const ARTICLES = [
  {
    href: "/bolivia",
    image: "/images/altiplano.jpg",
    en: ["Pre-Inca archaeology", "Highland stonework and ceremonial landscapes sit behind the Altiplano day. This card opens the 5-day Los Ceibos itinerary."],
    es: ["Arqueología preincaica", "La piedra de altura y los paisajes ceremoniales acompañan el día de Altiplano. Esta ficha abre el itinerario de 5 días."],
  },
  {
    href: "/bolivia",
    image: "/images/tarija-vineyard.jpg",
    en: ["Tarija vineyards", "Tarija grows wine and singani at altitude. The tour spends a full day in those vineyards above the valley."],
    es: ["Viñedos de Tarija", "Tarija cultiva vino y singani en altura. El tour dedica un día completo a esos viñedos."],
  },
  {
    href: "/bolivia",
    image: "/images/hotel-lobby.jpg",
    en: ["Los Ceibos & partner hotels", "Los Ceibos is the 5-star base in Tarija. Partner stays keep the 5-day route hosted from arrival to the Altiplano day."],
    es: ["Los Ceibos y hoteles socios", "Los Ceibos es la base 5 estrellas en Tarija. Las estadías socias sostienen la ruta de 5 días."],
  },
  {
    href: "/bolivia",
    image: "/images/cuisine.jpg",
    en: ["Bolivian cuisine", "The Tarija table is part of the luxury pace: market flavors, a hosted dinner, and time to stay at the hotel."],
    es: ["Cocina boliviana", "La mesa tarijeña es parte del ritmo: sabores de mercado, una cena y tiempo en el hotel."],
  },
];

export default function ExplorePage() {
  const { locale, t } = useLocale();
  return (
    <main className="shell py-10">
      <p className="text-sm muted">{t("explore")}</p>
      <h1 className="serif text-5xl mt-2">{locale === "es" ? "Bolivia, en cuatro lecturas" : "Bolivia, in four readings"}</h1>
      <div className="grid-cards mt-8">
        {ARTICLES.map((article, index) => {
          const [title, copy] = locale === "es" ? article.es : article.en;
          return (
            <Link key={title} href={article.href} className="card overflow-hidden">
              <div className="relative h-48">
                <Image src={article.image} alt={title} fill priority={index === 0} sizes="(max-width: 768px) 100vw, 360px" className="object-cover" />
              </div>
              <div className="p-5">
                <h2 className="serif text-2xl">{title}</h2>
                <p className="muted mt-3 leading-7">{copy}</p>
                <p className="mt-4 text-sm">{locale === "es" ? "Reservar el tour de 5 días" : "Book the 5-day tour"}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
