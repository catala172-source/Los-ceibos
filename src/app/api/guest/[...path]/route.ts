import { cleanBookingCode } from "@/lib/codes";
import { guestAccessView, guestAutomationView, guestStayView, guestTourView, publicRoomView } from "@/lib/guestView";
import { cleanEmail, cleanMultiline, cleanText, fail, json } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rateLimit";
import {
  cancelReservationByCode,
  createReservation,
  getPropertyBySlug,
  getQuote,
  getRoom,
  getRoomBySlugs,
  listProperties,
  listReviews,
  listRooms,
  listSeasonal,
  guestCheckout,
  lookupReservation,
  occupiedRanges,
  searchListings,
} from "@/lib/store";
import { accessForReservation, setFaceEnrollment } from "@/lib/access";
import { answerConcierge } from "@/lib/concierge";
import { escalateToHost } from "@/lib/partner";
import { createTourReservation, getTour, lookupTour } from "@/lib/tours";
import { isISODate } from "@/lib/dates";
import { saveReservationProfile } from "@/lib/crm";
import { createOverflowReferral, listOverflowOptions, lookupOverflow, orlandoFullyBooked } from "@/lib/overflow";
import { submitHostApplication } from "@/lib/hosts";

function interestsOf(value: unknown) {
  if (Array.isArray(value)) return value.map(String).slice(0, 8);
  return String(value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);
}

function profileFrom(body: Record<string, unknown>) {
  return {
    name: cleanText(body.guestName ?? body.name, 80),
    email: cleanEmail(body.guestEmail ?? body.email),
    phone: cleanText(body.guestPhone ?? body.phone, 40),
    whatsapp: cleanText(body.whatsapp, 40),
    nationality: cleanText(body.nationality, 80),
    city: cleanText(body.city, 80),
    guestOrigin: cleanText(body.guestOrigin, 40) || "international",
    preferredLanguage: body.preferredLanguage === "es" ? "es" : "en",
    interests: interestsOf(body.interests),
    dietary: cleanText(body.dietary, 200),
    roomPreferences: cleanText(body.roomPreferences, 200),
    marketingOptIn: Boolean(body.marketingOptIn),
  };
}

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await context.params;
    const url = new URL(request.url);

    if (path[0] === "listings") {
      const amenities = url.searchParams.get("amenities")?.split(",").filter(Boolean) ?? [];
      const data = await searchListings({
        checkIn: url.searchParams.get("checkIn") || undefined,
        checkOut: url.searchParams.get("checkOut") || undefined,
        guests: Number(url.searchParams.get("guests") || 0) || undefined,
        property: url.searchParams.get("property") || undefined,
        roomType: url.searchParams.get("roomType") || undefined,
        minPrice: Number(url.searchParams.get("minPrice") || 0) || undefined,
        maxPrice: Number(url.searchParams.get("maxPrice") || 0) || undefined,
        amenities,
      });
      const checkIn = url.searchParams.get("checkIn") || "";
      const checkOut = url.searchParams.get("checkOut") || "";
      let overflow: Awaited<ReturnType<typeof listOverflowOptions>> = [];
      let orlandoFull = false;
      if (isISODate(checkIn) && isISODate(checkOut) && checkOut > checkIn) {
        orlandoFull = await orlandoFullyBooked(checkIn, checkOut);
        if (orlandoFull || data.results.length === 0) {
          overflow = await listOverflowOptions(checkIn, checkOut);
        }
      }
      return json({
        ...data,
        results: data.results.map((item) => ({ ...item, room: publicRoomView(item.room) })),
        overflow,
        orlandoFull,
      });
    }

    if (path[0] === "overflow") {
      return json({
        options: await listOverflowOptions(
          url.searchParams.get("checkIn") || undefined,
          url.searchParams.get("checkOut") || undefined,
        ),
      });
    }

    if (path[0] === "properties" && path[1]) {
      const property = await getPropertyBySlug(path[1]);
      if (!property) return json({ error: "Property not found" }, 404);
      const rooms = await listRooms({ propertyId: property.id });
      return json({ property, rooms: rooms.map(publicRoomView) });
    }

    if (path[0] === "rooms" && path[1] && path[2] === "availability") {
      const room = await getRoom(Number(path[1]));
      if (!room) return json({ error: "Room not found" }, 404);
      return json({ ranges: await occupiedRanges(room.id) });
    }

    if (path[0] === "rooms" && path[1] && path[2]) {
      const room = await getRoomBySlugs(path[1], path[2]);
      if (!room) return json({ error: "Room not found" }, 404);
      const property = await getPropertyBySlug(path[1]);
      const [reviews, seasonal, ranges] = await Promise.all([
        listReviews(room.id),
        listSeasonal(room.id),
        occupiedRanges(room.id),
      ]);
      return json({ room: publicRoomView(room), property, reviews, seasonal, ranges });
    }

    if (path[0] === "lookup") {
      await enforceRateLimit(request, "guest-lookup", 12, 15 * 60 * 1000);
      const code = cleanBookingCode(url.searchParams.get("code"));
      const email = cleanEmail(url.searchParams.get("email"));
      if (!code) return json({ error: "Enter a confirmation code" }, 400);
      const reservation = await lookupReservation(code, email);
      if (reservation) {
        const access = await accessForReservation(reservation);
        return json({ reservation: guestStayView(reservation), access: guestAccessView(access), kind: "stay" });
      }
      const tour = await lookupTour(code, email);
      if (tour) return json({ reservation: guestTourView(tour), kind: "tour" });
      const overflow = await lookupOverflow(code, email);
      if (overflow) return json({ reservation: overflow, kind: "overflow" });
      return json({ error: "No booking found for that code" }, 404);
    }

    if (path[0] === "automation") {
      await enforceRateLimit(request, "guest-automation", 12, 15 * 60 * 1000);
      const code = cleanBookingCode(url.searchParams.get("code"));
      const email = cleanEmail(url.searchParams.get("email"));
      if (!code) return json({ error: "Enter a confirmation code" }, 400);
      const stay = await lookupReservation(code, email);
      const tour = stay ? null : await lookupTour(code, email);
      if (!stay && !tour) return json({ error: "No booking found for that code" }, 404);
      const { getAutomationRun, syncStayAutomation, syncTourAutomation } = await import("@/lib/automations");
      const run = (await getAutomationRun(code)) ?? (stay ? await syncStayAutomation(code) : await syncTourAutomation(code));
      if (!run) return json({ error: "No automation run for that booking" }, 404);
      return json({ run: guestAutomationView(run) });
    }

    if (path[0] === "tour") {
      const tour = await getTour();
      if (!tour) return json({ error: "Tour not found" }, 404);
      return json({ tour });
    }

    if (path[0] === "meta") {
      return json({
        properties: await listProperties(),
        rooms: (await listRooms({ activeOnly: true })).map(publicRoomView),
      });
    }

    return json({ error: "Not found" }, 404);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "Enter a valid email" || message.startsWith("Too many attempts")) return fail(error);
    return fail(error, 500);
  }
}

export async function POST(request: Request, context: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await context.params;
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

    if (path[0] === "quote") {
      const roomId = Number(body.roomId);
      const checkIn = String(body.checkIn ?? "");
      const checkOut = String(body.checkOut ?? "");
      if (!roomId || !isISODate(checkIn) || !isISODate(checkOut) || checkOut <= checkIn) {
        return json({ error: "Choose valid dates" }, 400);
      }
      return json({ quote: await getQuote(roomId, checkIn, checkOut) });
    }

    if (path[0] === "reservations") {
      await enforceRateLimit(request, "guest-reserve", 10, 15 * 60 * 1000);
      const reservation = await createReservation({
        roomId: Number(body.roomId),
        guestName: cleanText(body.guestName, 80),
        guestEmail: cleanEmail(body.guestEmail),
        guestPhone: cleanText(body.guestPhone, 40),
        guests: Number(body.guests || 1),
        checkIn: String(body.checkIn ?? ""),
        checkOut: String(body.checkOut ?? ""),
        specialRequests: cleanMultiline(body.specialRequests, 500),
        guestOrigin: cleanText(body.guestOrigin, 40) || "international",
      });
      await saveReservationProfile(reservation.id, profileFrom(body));
      const access = await accessForReservation(reservation);
      const { syncStayAutomation } = await import("@/lib/automations");
      const automation = await syncStayAutomation(reservation.confirmation_code);
      return json({
        reservation: guestStayView(reservation),
        access: guestAccessView(access),
        automation: automation ? guestAutomationView(automation) : null,
      }, 201);
    }

    if (path[0] === "cancel") {
      await enforceRateLimit(request, "guest-cancel", 8, 15 * 60 * 1000);
      const reservation = await cancelReservationByCode(cleanBookingCode(body.code), cleanEmail(body.email));
      return json({ reservation: guestStayView(reservation) });
    }

    if (path[0] === "checkout") {
      await enforceRateLimit(request, "guest-checkout", 8, 15 * 60 * 1000);
      const reservation = await guestCheckout(cleanBookingCode(body.code), cleanEmail(body.email));
      return json({ reservation: guestStayView(reservation) });
    }

    if (path[0] === "face") {
      await enforceRateLimit(request, "guest-face", 8, 15 * 60 * 1000);
      const reservation = await lookupReservation(cleanBookingCode(body.code), cleanEmail(body.email));
      if (!reservation) return json({ error: "No booking found for that code" }, 404);
      await setFaceEnrollment(reservation.id, Boolean(body.enrolled));
      return json({ ok: true, face_enrolled: Boolean(body.enrolled) });
    }

    if (path[0] === "tour") {
      await enforceRateLimit(request, "guest-tour", 8, 15 * 60 * 1000);
      const reservation = await createTourReservation({
        guestName: cleanText(body.guestName, 80),
        guestEmail: cleanEmail(body.guestEmail),
        guestPhone: cleanText(body.guestPhone, 40),
        guestOrigin: cleanText(body.guestOrigin, 40) || "us",
        startDate: String(body.startDate ?? ""),
        groupSize: Number(body.groupSize || 1),
        notes: cleanMultiline(body.notes, 500),
        whatsapp: cleanText(body.whatsapp, 40),
        nationality: cleanText(body.nationality, 80),
        city: cleanText(body.city, 80),
        preferredLanguage: body.preferredLanguage === "es" ? "es" : "en",
        interests: interestsOf(body.interests),
        dietary: cleanText(body.dietary, 200),
        roomPreferences: cleanText(body.roomPreferences, 200),
        marketingOptIn: Boolean(body.marketingOptIn),
      });
      return json({ reservation: guestTourView(reservation) }, 201);
    }

    if (path[0] === "overflow") {
      await enforceRateLimit(request, "guest-overflow", 8, 15 * 60 * 1000);
      const profile = profileFrom(body);
      const referral = await createOverflowReferral({
        ...profile,
        inventoryId: Number(body.inventoryId),
        checkIn: String(body.checkIn ?? ""),
        checkOut: String(body.checkOut ?? ""),
        guests: Number(body.guests || 1),
        notes: cleanMultiline(body.notes, 500),
      });
      return json({ referral }, 201);
    }

    if (path[0] === "host-application") {
      await enforceRateLimit(request, "guest-host-application", 6, 15 * 60 * 1000);
      const application = await submitHostApplication({
        name: cleanText(body.name, 80),
        email: cleanEmail(body.email),
        phone: cleanText(body.phone, 40),
        whatsapp: cleanText(body.whatsapp, 40),
        city: cleanText(body.city, 80),
        country: cleanText(body.country, 80),
        propertyName: cleanText(body.propertyName, 120),
        propertyType: cleanText(body.propertyType, 40) || "house",
        roomsCount: Number(body.roomsCount || 1),
        availabilityNotes: cleanMultiline(body.availabilityNotes, 800),
        preferredLanguage: body.preferredLanguage === "es" ? "es" : "en",
      });
      return json({ application: { id: application.id, property_name: application.property_name, status: application.status } }, 201);
    }

    if (path[0] === "concierge") {
      const locale = body.locale === "es" ? "es" : "en";
      return json(answerConcierge(cleanMultiline(body.message, 500), locale));
    }

    if (path[0] === "escalate") {
      await enforceRateLimit(request, "guest-escalate", 8, 15 * 60 * 1000);
      await escalateToHost({
        name: cleanText(body.name, 80),
        email: cleanEmail(body.email),
        locale: body.locale === "es" ? "es" : "en",
        message: cleanMultiline(body.message, 800),
      });
      return json({ ok: true });
    }

    return json({ error: "Not found" }, 404);
  } catch (error) {
    return fail(error);
  }
}
