type Locale = "en" | "es";

const FAQ: { keys: string[]; en: string; es: string }[] = [
  {
    keys: ["pin", "code", "lock", "smart", "cerradura", "clave", "codigo", "código"],
    en: "Your Los Ceibos Orlando PIN is created with the booking and works only from 3:00 pm on check-in until 11:00 am on checkout. It opens the front door and your room handle. Find it on the confirmation page or under My booking.",
    es: "El PIN de Los Ceibos Orlando se crea con la reserva y funciona solo desde las 15:00 del check-in hasta las 11:00 del checkout. Abre la puerta principal y la manija de su habitación. Está en la confirmación o en Mi reserva.",
  },
  {
    keys: ["face", "facial", "reconocimiento", "rostro"],
    en: "Face check-in is optional. You can enroll from My booking. If face check-in is off or fails, the time-bound PIN is always the fallback.",
    es: "El check-in facial es opcional. Puede registrarlo desde Mi reserva. Si está apagado o falla, el PIN con horario siempre es el respaldo.",
  },
  {
    keys: ["wifi", "wi-fi", "internet"],
    en: "Orlando sucursal wifi is LosCeibos-Guest. The password is in the check-in notes on your booking.",
    es: "El wifi de la sucursal de Orlando es LosCeibos-Guest. La clave está en las notas de check-in de su reserva.",
  },
  {
    keys: ["rule", "rules", "quiet", "regla", "normas", "silencio"],
    en: "House rules: check-in from 3:00 pm, checkout by 11:00 am, quiet hours after 10:00 pm, no parties, no smoking indoors.",
    es: "Normas: check-in desde las 15:00, checkout a las 11:00, silencio después de las 22:00, sin fiestas y sin fumar adentro.",
  },
  {
    keys: ["orlando", "tip", "tips", "visit"],
    en: "From the Orlando house, guests usually plan a lake walk, a relaxed dinner nearby, and an easy airport transfer. The host can share a short list if you escalate.",
    es: "Desde la casa de Orlando, los huéspedes suelen planear un paseo junto al lago, una cena cercana y un traslado simple al aeropuerto. El anfitrión puede enviar una lista corta si escala la consulta.",
  },
  {
    keys: ["tour", "bolivia", "tarija", "5000", "5,000", "itinerary", "itinerario", "viaje"],
    en: "The Bolivia 5-Day Luxury Experience is about $5,000 per guest, excluding flights. It is based at Los Ceibos, the 5-star hotel in Tarija, with vineyard days and an Altiplano day. Open the Bolivia tour page to choose a date and group size.",
    es: "La experiencia de lujo de 5 días en Bolivia cuesta unos $5,000 por huésped, sin vuelos. La base es Los Ceibos, el hotel 5 estrellas de Tarija, con días de viñedo y un día en el Altiplano. Abra la página del tour para elegir fecha y grupo.",
  },
  {
    keys: ["vineyard", "wine", "viñedo", "vino", "singani"],
    en: "Tarija sits high, and the tour spends time in the vineyards above the valley, including a hosted tasting. Those days are part of the 5-day Los Ceibos itinerary.",
    es: "Tarija está en altura, y el tour pasa tiempo en los viñedos sobre el valle, con una cata. Esos días forman parte del itinerario de 5 días en Los Ceibos.",
  },
  {
    keys: ["altiplano", "uyuni", "salar"],
    en: "Day 5 of the luxury experience is the Altiplano: wide light, high air, and a guided landscape day before departure. Flights are not included in the $5,000 price.",
    es: "El día 5 de la experiencia es el Altiplano: luz amplia, aire alto y un día guiado de paisaje antes de la salida. Los vuelos no están incluidos en el precio de $5,000.",
  },
  {
    keys: ["hotel", "ceibos", "partner", "socio"],
    en: "Los Ceibos is the 5-star partner hotel in Tarija. US guests stay there on the Bolivia tour; Bolivian guests are referred to the Orlando sucursal.",
    es: "Los Ceibos es el hotel socio 5 estrellas en Tarija. Los huéspedes de EE. UU. se hospedan allí en el tour; los huéspedes bolivianos son referidos a la sucursal de Orlando.",
  },
];

export function answerConcierge(message: string, locale: Locale) {
  const text = message.toLowerCase();
  const hit = FAQ.find((item) => item.keys.some((key) => text.includes(key)));
  if (hit) return { answer: locale === "es" ? hit.es : hit.en, escalate: false };
  return {
    answer:
      locale === "es"
        ? "Puedo ayudar con el PIN, el check-in facial, el wifi, las normas de la casa, Orlando y el tour de 5 días a Los Ceibos en Tarija. Si prefiere, escale la pregunta al anfitrión."
        : "I can help with the PIN, face check-in, wifi, house rules, Orlando tips, and the 5-day Los Ceibos tour in Tarija. You can also escalate to the host.",
    escalate: true,
  };
}
