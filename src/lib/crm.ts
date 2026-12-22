import { sql } from "./db";
import { asStringArray, num } from "./money";

export type GuestProfileInput = {
  name: string;
  email: string;
  phone?: string;
  whatsapp?: string;
  nationality?: string;
  city?: string;
  guestOrigin?: string;
  preferredLanguage?: string;
  interests?: string[];
  dietary?: string;
  roomPreferences?: string;
  marketingOptIn?: boolean;
};

export type GuestProfile = {
  id: number;
  email: string;
  name: string;
  phone: string;
  whatsapp: string;
  nationality: string;
  city: string;
  guest_origin: string;
  preferred_language: string;
  interests: string[];
  dietary: string;
  room_preferences: string;
  marketing_opt_in: boolean;
  vip_notes: string;
  lifetime_value: number;
  stay_count: number;
  history: { code: string; kind: string; label: string; total: number; status: string }[];
};

function mapProfile(row: Record<string, unknown>): Omit<GuestProfile, "lifetime_value" | "stay_count" | "history"> {
  return {
    id: num(row.id),
    email: String(row.email),
    name: String(row.name ?? ""),
    phone: String(row.phone ?? ""),
    whatsapp: String(row.whatsapp ?? ""),
    nationality: String(row.nationality ?? ""),
    city: String(row.city ?? ""),
    guest_origin: String(row.guest_origin ?? "international"),
    preferred_language: String(row.preferred_language ?? "en"),
    interests: asStringArray(row.interests),
    dietary: String(row.dietary ?? ""),
    room_preferences: String(row.room_preferences ?? ""),
    marketing_opt_in: Boolean(row.marketing_opt_in),
    vip_notes: String(row.vip_notes ?? ""),
  };
}

export async function upsertGuestProfile(input: GuestProfileInput) {
  const email = input.email.trim().toLowerCase();
  if (!email) return null;
  await sql(
    `insert into guest_profiles (
      email, name, phone, whatsapp, nationality, city, guest_origin, preferred_language,
      interests, dietary, room_preferences, marketing_opt_in, updated_at
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12, now())
    on conflict (email) do update set
      name = excluded.name,
      phone = excluded.phone,
      whatsapp = excluded.whatsapp,
      nationality = excluded.nationality,
      city = excluded.city,
      guest_origin = excluded.guest_origin,
      preferred_language = excluded.preferred_language,
      interests = excluded.interests,
      dietary = excluded.dietary,
      room_preferences = excluded.room_preferences,
      marketing_opt_in = excluded.marketing_opt_in,
      updated_at = now()`,
    [
      email,
      input.name,
      input.phone ?? "",
      input.whatsapp || input.phone || "",
      input.nationality ?? "",
      input.city ?? "",
      input.guestOrigin ?? "international",
      input.preferredLanguage === "es" ? "es" : "en",
      JSON.stringify(input.interests ?? []),
      input.dietary ?? "",
      input.roomPreferences ?? "",
      Boolean(input.marketingOptIn),
    ],
  );
  return email;
}

async function historyFor(email: string) {
  const stays = await sql<Record<string, unknown>>(
    `select confirmation_code, status, total, check_in::text as check_in, 'stay' as kind
     from reservations where lower(guest_email) = $1 order by check_in desc`,
    [email],
  );
  const tours = await sql<Record<string, unknown>>(
    `select confirmation_code, status, total, start_date::text as check_in, 'tour' as kind
     from tour_reservations where lower(guest_email) = $1 order by start_date desc`,
    [email],
  );
  const overflow = await sql<Record<string, unknown>>(
    `select confirmation_code, status, total, check_in::text as check_in, 'overflow' as kind
     from overflow_referrals where lower(guest_email) = $1 order by check_in desc`,
    [email],
  );
  const rows = [...stays, ...tours, ...overflow];
  const history = rows.map((row) => ({
    code: String(row.confirmation_code),
    kind: String(row.kind),
    label: String(row.check_in).slice(0, 10),
    total: num(row.total),
    status: String(row.status),
  }));
  const counted = rows.filter((row) => !["canceled", "declined"].includes(String(row.status)));
  return {
    history,
    stay_count: counted.length,
    lifetime_value: counted.reduce((sum, row) => sum + num(row.total), 0),
  };
}

export async function listGuestProfiles(filters: { q?: string; interest?: string; origin?: string }) {
  const rows = await sql<Record<string, unknown>>("select * from guest_profiles order by name, email");
  const profiles: GuestProfile[] = [];
  for (const row of rows) {
    const base = mapProfile(row);
    if (filters.q) {
      const hay = `${base.name} ${base.email} ${base.city} ${base.nationality}`.toLowerCase();
      if (!hay.includes(filters.q.toLowerCase())) continue;
    }
    if (filters.origin && base.guest_origin !== filters.origin) continue;
    if (filters.interest && !base.interests.includes(filters.interest)) continue;
    const stats = await historyFor(base.email);
    profiles.push({ ...base, ...stats });
  }
  return profiles.sort((a, b) => b.lifetime_value - a.lifetime_value);
}

export async function updateVipNotes(id: number, notes: string) {
  await sql("update guest_profiles set vip_notes = $2, updated_at = now() where id = $1", [id, notes]);
}

export async function saveReservationProfile(reservationId: number, input: GuestProfileInput) {
  await upsertGuestProfile(input);
  await sql(
    `update reservations set
      whatsapp = $2, nationality = $3, city = $4, preferred_language = $5,
      interests = $6::jsonb, dietary = $7, room_preferences = $8, marketing_opt_in = $9
     where id = $1`,
    [
      reservationId,
      input.whatsapp || input.phone || "",
      input.nationality ?? "",
      input.city ?? "",
      input.preferredLanguage === "es" ? "es" : "en",
      JSON.stringify(input.interests ?? []),
      input.dietary ?? "",
      input.roomPreferences ?? "",
      Boolean(input.marketingOptIn),
    ],
  );
}
