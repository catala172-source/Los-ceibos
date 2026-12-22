"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type Locale = "en" | "es";

const dict = {
  en: {
    brand: "Los Ceibos",
    guestTag: "Bolivia–US exchange",
    hostTag: "Host desk",
    stays: "Orlando stays",
    tour: "Bolivia tour",
    explore: "Explore Bolivia",
    booking: "My booking",
    listHome: "List your home",
    guest: "Guest",
    host: "Host",
    search: "Search rooms",
    checkIn: "Check-in",
    checkOut: "Check-out",
    guests: "Guests",
    heroKicker: "Orlando sucursal · Bolivian guests welcome",
    heroTitle: "Two rooms open now in the Orlando house.",
    heroCopy: "Los Ceibos Orlando Sucursal hosts Bolivian and international guests in two upgraded rooms. The other direction is a 5-day stay at Los Ceibos in Tarija.",
    openRooms: "Open rooms",
    readyNow: "Ready for the next arrival",
    seeStays: "See Orlando rooms",
    bookTour: "Reserve the Bolivia tour",
    pin: "Access PIN",
    pinHelp: "Valid from 3:00 pm on arrival until 11:00 am on departure. Opens the front door and your room.",
    face: "Face check-in",
    faceHelp: "Optional. The PIN always works if face check-in is off.",
    enrollFace: "Enroll face check-in",
    clearFace: "Use PIN only",
    checkoutStay: "Check out and request cleaning",
    cancel: "Cancel reservation",
    lookup: "Find stay",
    code: "Confirmation code",
    concierge: "Concierge",
    ask: "Ask about PIN, wifi, or the Tarija tour",
    send: "Send",
    escalate: "Escalate to host",
    tourTitle: "Bolivia 5-Day Luxury Experience",
    tourPrice: "$5,000 per guest, excluding flights",
    reserveTour: "Request this tour",
    group: "Group size",
    startDate: "Start date",
    origin: "Traveling from",
  },
  es: {
    brand: "Los Ceibos",
    guestTag: "Intercambio Bolivia–EE. UU.",
    hostTag: "Mesa del anfitrión",
    stays: "Estadías en Orlando",
    tour: "Tour Bolivia",
    explore: "Explorar Bolivia",
    booking: "Mi reserva",
    listHome: "Publica tu casa",
    guest: "Huésped",
    host: "Anfitrión",
    search: "Buscar habitaciones",
    checkIn: "Llegada",
    checkOut: "Salida",
    guests: "Huéspedes",
    heroKicker: "Sucursal Orlando · huéspedes bolivianos bienvenidos",
    heroTitle: "Dos habitaciones abiertas en la casa de Orlando.",
    heroCopy: "Los Ceibos Orlando Sucursal recibe a huéspedes bolivianos e internacionales en dos habitaciones renovadas. El otro sentido es una estadía de 5 días en Los Ceibos, Tarija.",
    openRooms: "Habitaciones abiertas",
    readyNow: "Listas para la próxima llegada",
    seeStays: "Ver habitaciones en Orlando",
    bookTour: "Reservar el tour a Bolivia",
    pin: "PIN de acceso",
    pinHelp: "Válido desde las 15:00 de la llegada hasta las 11:00 de la salida. Abre la puerta principal y su habitación.",
    face: "Check-in facial",
    faceHelp: "Opcional. El PIN siempre funciona si el check-in facial está apagado.",
    enrollFace: "Registrar check-in facial",
    clearFace: "Usar solo PIN",
    checkoutStay: "Hacer checkout y pedir limpieza",
    cancel: "Cancelar reserva",
    lookup: "Buscar estadía",
    code: "Código de confirmación",
    concierge: "Conserjería",
    ask: "Pregunte por el PIN, el wifi o el tour a Tarija",
    send: "Enviar",
    escalate: "Escalar al anfitrión",
    tourTitle: "Experiencia de lujo de 5 días en Bolivia",
    tourPrice: "$5,000 por huésped, sin vuelos",
    reserveTour: "Solicitar este tour",
    group: "Tamaño del grupo",
    startDate: "Fecha de inicio",
    origin: "Viaja desde",
  },
} as const;

type Key = keyof typeof dict.en;

const LocaleContext = createContext<{ locale: Locale; setLocale: (locale: Locale) => void; t: (key: Key) => string }>({
  locale: "en",
  setLocale: () => undefined,
  t: (key) => dict.en[key],
});

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  useEffect(() => {
    const saved = window.localStorage.getItem("lc-locale");
    if (saved === "es" || saved === "en") setLocaleState(saved);
  }, []);
  const value = useMemo(
    () => ({
      locale,
      setLocale: (next: Locale) => {
        setLocaleState(next);
        window.localStorage.setItem("lc-locale", next);
      },
      t: (key: Key) => dict[locale][key],
    }),
    [locale],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}
