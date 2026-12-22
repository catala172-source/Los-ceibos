import { sql } from "./db";
import { makeBookingCode } from "./codes";
import { isISODate, todayISO } from "./dates";
import { num } from "./money";

export type TourProduct = {
  id: number;
  slug: string;
  name: string;
  name_es: string;
  summary: string;
  summary_es: string;
  price_per_guest: number;
  duration_days: number;
  excludes_flights: boolean;
};

export type TourReservation = {
  id: number;
  tour_id: number;
  confirmation_code: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  guest_origin: string;
  start_date: string;
  group_size: number;
  total: number;
  status: string;
  notes: string;
  tour_name?: string;
};

function mapTour(row: Record<string, unknown>): TourProduct {
  return {
    id: num(row.id),
    slug: String(row.slug),
    name: String(row.name),
    name_es: String(row.name_es),
    summary: String(row.summary),
    summary_es: String(row.summary_es),
    price_per_guest: num(row.price_per_guest),
    duration_days: num(row.duration_days),
    excludes_flights: Boolean(row.excludes_flights),
  };
}

function mapTourReservation(row: Record<string, unknown>): TourReservation {
  return {
    id: num(row.id),
    tour_id: num(row.tour_id),
    confirmation_code: String(row.confirmation_code),
    guest_name: String(row.guest_name),
    guest_email: String(row.guest_email ?? ""),
    guest_phone: String(row.guest_phone ?? ""),
    guest_origin: String(row.guest_origin ?? "us"),
    start_date: String(row.start_date).slice(0, 10),
    group_size: num(row.group_size),
    total: num(row.total),
    status: String(row.status),
    notes: String(row.notes ?? ""),
    tour_name: row.tour_name ? String(row.tour_name) : undefined,
  };
}

export async function getTour(slug = "bolivia-5-day") {
  const rows = await sql<Record<string, unknown>>("select * from tour_products where slug = $1", [slug]);
  return rows[0] ? mapTour(rows[0]) : null;
}

export async function listTourReservations() {
  const rows = await sql<Record<string, unknown>>(
    `select t.*, t.start_date::text as start_date, p.name as tour_name
     from tour_reservations t join tour_products p on p.id = t.tour_id
     order by t.start_date desc`,
  );
  return rows.map(mapTourReservation);
}

export async function lookupTour(code: string, email?: string) {
  const rows = await sql<Record<string, unknown>>(
    `select t.*, t.start_date::text as start_date, p.name as tour_name
     from tour_reservations t join tour_products p on p.id = t.tour_id
     where upper(t.confirmation_code) = upper($1)
       and ($2 = '' or lower(t.guest_email) = lower($2))`,
    [code.trim(), email?.trim() ?? ""],
  );
  return rows[0] ? mapTourReservation(rows[0]) : null;
}

export async function createTourReservation(input: {
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestOrigin: string;
  startDate: string;
  groupSize: number;
  notes: string;
  whatsapp?: string;
  nationality?: string;
  city?: string;
  preferredLanguage?: string;
  interests?: string[];
  dietary?: string;
  roomPreferences?: string;
  marketingOptIn?: boolean;
}) {
  const tour = await getTour();
  if (!tour) throw new Error("Tour is not available");
  if (!input.guestName.trim()) throw new Error("Guest name is required");
  if (!isISODate(input.startDate) || input.startDate < todayISO()) throw new Error("Choose a future start date");
  if (input.groupSize < 1 || input.groupSize > 8) throw new Error("Group size must be between 1 and 8");
  const total = tour.price_per_guest * input.groupSize;
  let code = makeBookingCode("LC");
  const rows = await sql<Record<string, unknown>>(
    `insert into tour_reservations (
      tour_id, confirmation_code, guest_name, guest_email, guest_phone, guest_origin, start_date, group_size, total, status, notes
    ) values ($1,$2,$3,$4,$5,$6,$7::date,$8,$9,'requested',$10)
    returning *, start_date::text as start_date`,
    [
      tour.id,
      code,
      input.guestName,
      input.guestEmail,
      input.guestPhone,
      input.guestOrigin || "us",
      input.startDate,
      input.groupSize,
      total,
      input.notes,
    ],
  );
  const reservation = mapTourReservation(rows[0]);
  const commission = Math.round(total * 0.12 * 100) / 100;
  await sql(
    `insert into partner_ledger (direction, reference_code, guest_name, gross_amount, commission_rate, commission_amount, partner_name, status)
     values ('us_to_tarija',$1,$2,$3,12,$4,'Los Ceibos Tarija','accrued')`,
    [reservation.confirmation_code, reservation.guest_name, total, commission],
  );
  await sql(
    `update tour_reservations set
      whatsapp=$2, nationality=$3, city=$4, preferred_language=$5, interests=$6::jsonb,
      dietary=$7, room_preferences=$8, marketing_opt_in=$9
     where id=$1`,
    [
      reservation.id,
      input.whatsapp || input.guestPhone,
      input.nationality ?? "",
      input.city ?? "",
      input.preferredLanguage === "es" ? "es" : "en",
      JSON.stringify(input.interests ?? []),
      input.dietary ?? "",
      input.roomPreferences ?? "",
      Boolean(input.marketingOptIn),
    ],
  );
  const { upsertGuestProfile } = await import("./crm");
  await upsertGuestProfile({
    name: input.guestName,
    email: input.guestEmail,
    phone: input.guestPhone,
    whatsapp: input.whatsapp,
    nationality: input.nationality,
    city: input.city,
    guestOrigin: input.guestOrigin,
    preferredLanguage: input.preferredLanguage,
    interests: input.interests,
    dietary: input.dietary,
    roomPreferences: input.roomPreferences,
    marketingOptIn: input.marketingOptIn,
  });
  const { syncTourAutomation } = await import("./automations");
  await syncTourAutomation(reservation.confirmation_code);
  return { ...reservation, tour_name: tour.name };
}

export async function updateTourStatus(id: number, status: string) {
  await sql("update tour_reservations set status = $2 where id = $1", [id, status]);
}
