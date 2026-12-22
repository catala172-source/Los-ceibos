import { sql, withTransaction } from "./db";
import { makeBookingCode } from "./codes";
import { addDays, isISODate, nightsBetween, rangesOverlap, todayISO } from "./dates";
import { asStringArray, num } from "./money";
import { quoteStay } from "./pricing";
import type {
  CalendarBlock,
  HousekeepingTask,
  Property,
  Quote,
  Reservation,
  ReservationStatus,
  Review,
  Room,
  RoomStatus,
  SeasonalRate,
  TaskStatus,
  UpgradeTask,
} from "./types";

const OCCUPYING: ReservationStatus[] = ["pending", "confirmed", "checked_in"];

function mapProperty(row: Record<string, unknown>): Property {
  return {
    id: num(row.id),
    name: String(row.name),
    slug: String(row.slug),
    property_type: String(row.property_type),
    tagline: String(row.tagline ?? ""),
    description: String(row.description ?? ""),
    address: String(row.address ?? ""),
    city: String(row.city ?? ""),
    region: String(row.region ?? ""),
    country: String(row.country ?? ""),
    photos: asStringArray(row.photos),
    amenities: asStringArray(row.amenities),
    house_rules: asStringArray(row.house_rules),
  };
}

function mapRoom(row: Record<string, unknown>): Room {
  return {
    id: num(row.id),
    property_id: num(row.property_id),
    name: String(row.name),
    slug: String(row.slug),
    room_type: String(row.room_type),
    status: String(row.status) as RoomStatus,
    description: String(row.description ?? ""),
    bed_setup: String(row.bed_setup ?? ""),
    bedrooms: num(row.bedrooms),
    bathrooms: num(row.bathrooms),
    max_guests: num(row.max_guests),
    photos: asStringArray(row.photos),
    amenities: asStringArray(row.amenities),
    base_rate: num(row.base_rate),
    weekend_rate: num(row.weekend_rate),
    cleaning_fee: num(row.cleaning_fee),
    min_nights: num(row.min_nights),
    stay_discount_nights: num(row.stay_discount_nights),
    stay_discount_percent: num(row.stay_discount_percent),
    weekly_discount_percent: num(row.weekly_discount_percent),
    instant_book: Boolean(row.instant_book),
    check_in_instructions: String(row.check_in_instructions ?? ""),
    upgrade_budget: num(row.upgrade_budget),
    sort_order: num(row.sort_order),
    room_number: String(row.room_number ?? ""),
    readiness: String(row.readiness ?? "ready"),
    property_name: row.property_name ? String(row.property_name) : undefined,
    property_slug: row.property_slug ? String(row.property_slug) : undefined,
    city: row.city ? String(row.city) : undefined,
    region: row.region ? String(row.region) : undefined,
  };
}

function mapReservation(row: Record<string, unknown>): Reservation {
  return {
    id: num(row.id),
    room_id: num(row.room_id),
    confirmation_code: String(row.confirmation_code),
    guest_name: String(row.guest_name),
    guest_email: String(row.guest_email ?? ""),
    guest_phone: String(row.guest_phone ?? ""),
    guests: num(row.guests),
    check_in: String(row.check_in).slice(0, 10),
    check_out: String(row.check_out).slice(0, 10),
    status: String(row.status) as ReservationStatus,
    nightly_subtotal: num(row.nightly_subtotal),
    discount_amount: num(row.discount_amount),
    cleaning_fee: num(row.cleaning_fee),
    total: num(row.total),
    special_requests: String(row.special_requests ?? ""),
    host_notes: String(row.host_notes ?? ""),
    source: String(row.source ?? "guest"),
    guest_origin: String(row.guest_origin ?? "international"),
    access_pin: String(row.access_pin ?? ""),
    face_enrolled: Boolean(row.face_enrolled),
    room_name: row.room_name ? String(row.room_name) : undefined,
    property_name: row.property_name ? String(row.property_name) : undefined,
    check_in_instructions: row.check_in_instructions ? String(row.check_in_instructions) : undefined,
  };
}

function mapSeasonal(row: Record<string, unknown>): SeasonalRate {
  return {
    id: num(row.id),
    room_id: num(row.room_id),
    name: String(row.name),
    start_date: String(row.start_date).slice(0, 10),
    end_date: String(row.end_date).slice(0, 10),
    nightly_rate: num(row.nightly_rate),
    weekend_rate: num(row.weekend_rate),
  };
}

const ROOM_SELECT = `
  select r.*, p.name as property_name, p.slug as property_slug, p.city, p.region
  from rooms r
  join properties p on p.id = r.property_id
`;

export async function listProperties(): Promise<Property[]> {
  const rows = await sql<Record<string, unknown>>("select * from properties order by id");
  return rows.map(mapProperty);
}

export async function getPropertyBySlug(slug: string): Promise<Property | null> {
  const resolved = slug === "casa-vista" ? "los-ceibos-orlando" : slug;
  const rows = await sql<Record<string, unknown>>("select * from properties where slug = $1", [resolved]);
  return rows[0] ? mapProperty(rows[0]) : null;
}

export async function getPropertyById(id: number): Promise<Property | null> {
  const rows = await sql<Record<string, unknown>>("select * from properties where id = $1", [id]);
  return rows[0] ? mapProperty(rows[0]) : null;
}

export async function listRooms(opts?: { propertyId?: number; activeOnly?: boolean }): Promise<Room[]> {
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (opts?.propertyId) {
    params.push(opts.propertyId);
    clauses.push(`r.property_id = $${params.length}`);
  }
  if (opts?.activeOnly) clauses.push(`r.status = 'active'`);
  const where = clauses.length ? `where ${clauses.join(" and ")}` : "";
  const rows = await sql<Record<string, unknown>>(
    `${ROOM_SELECT} ${where} order by p.id, r.sort_order, r.id`,
    params,
  );
  return rows.map(mapRoom);
}

export async function getRoom(id: number): Promise<Room | null> {
  const rows = await sql<Record<string, unknown>>(`${ROOM_SELECT} where r.id = $1`, [id]);
  return rows[0] ? mapRoom(rows[0]) : null;
}

export async function getRoomBySlugs(propertySlug: string, roomSlug: string): Promise<Room | null> {
  const rows = await sql<Record<string, unknown>>(
    `${ROOM_SELECT} where p.slug = $1 and r.slug = $2`,
    [propertySlug === "casa-vista" ? "los-ceibos-orlando" : propertySlug, roomSlug],
  );
  return rows[0] ? mapRoom(rows[0]) : null;
}

export async function listSeasonal(roomId: number): Promise<SeasonalRate[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, room_id, name, start_date::text, end_date::text, nightly_rate, weekend_rate from seasonal_rates where room_id = $1 order by start_date",
    [roomId],
  );
  return rows.map(mapSeasonal);
}

export async function listReviews(roomId: number): Promise<Review[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, room_id, guest_name, rating, comment, stay_label from reviews where room_id = $1 order by id desc",
    [roomId],
  );
  return rows.map((row) => ({
    id: num(row.id),
    room_id: num(row.room_id),
    guest_name: String(row.guest_name),
    rating: num(row.rating),
    comment: String(row.comment),
    stay_label: String(row.stay_label ?? ""),
  }));
}

export async function occupiedRanges(roomId: number): Promise<{ start: string; end: string; kind: string }[]> {
  const reservations = await sql<Record<string, unknown>>(
    `select check_in::text as start, check_out::text as end, status
     from reservations
     where room_id = $1 and status = any($2::text[])`,
    [roomId, OCCUPYING],
  );
  const blocks = await sql<Record<string, unknown>>(
    `select start_date::text as start, end_date::text as end from calendar_blocks where room_id = $1`,
    [roomId],
  );
  return [
    ...reservations.map((row) => ({
      start: String(row.start).slice(0, 10),
      end: String(row.end).slice(0, 10),
      kind: String(row.status),
    })),
    ...blocks.map((row) => ({
      start: String(row.start).slice(0, 10),
      end: String(row.end).slice(0, 10),
      kind: "blocked",
    })),
  ];
}

export async function isRangeFree(
  roomId: number,
  checkIn: string,
  checkOut: string,
  ignoreReservationId?: number,
): Promise<boolean> {
  const reservations = await sql<{ id: number }>(
    `select id from reservations
     where room_id = $1
       and status = any($2::text[])
       and check_in < $4::date
       and check_out > $3::date
       and ($5::int is null or id <> $5)`,
    [roomId, OCCUPYING, checkIn, checkOut, ignoreReservationId ?? null],
  );
  if (reservations.length) return false;
  const blocks = await sql<{ id: number }>(
    `select id from calendar_blocks
     where room_id = $1 and start_date < $3::date and end_date > $2::date`,
    [roomId, checkIn, checkOut],
  );
  return blocks.length === 0;
}

export type ListingFilters = {
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  property?: string;
  roomType?: string;
  minPrice?: number;
  maxPrice?: number;
  amenities?: string[];
};

export async function searchListings(filters: ListingFilters) {
  const rooms = await listRooms({ activeOnly: true });
  const properties = await listProperties();
  const results = [];
  for (const room of rooms) {
    if (filters.property && room.property_slug !== filters.property) continue;
    if (filters.roomType && room.room_type !== filters.roomType) continue;
    if (filters.guests && room.max_guests < filters.guests) continue;
    if (filters.minPrice && room.base_rate < filters.minPrice) continue;
    if (filters.maxPrice && room.base_rate > filters.maxPrice) continue;
    if (filters.amenities?.length) {
      const have = new Set([...room.amenities, ...(properties.find((p) => p.id === room.property_id)?.amenities ?? [])]);
      if (!filters.amenities.every((item) => have.has(item))) continue;
    }
    if (filters.checkIn && filters.checkOut) {
      if (!isISODate(filters.checkIn) || !isISODate(filters.checkOut) || filters.checkOut <= filters.checkIn) continue;
      if (nightsBetween(filters.checkIn, filters.checkOut) < room.min_nights) continue;
      const free = await isRangeFree(room.id, filters.checkIn, filters.checkOut);
      if (!free) continue;
    }
    const reviews = await listReviews(room.id);
    const rating = reviews.length
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : null;
    results.push({ room, rating, reviewCount: reviews.length });
  }
  return { properties, results };
}

export async function getQuote(roomId: number, checkIn: string, checkOut: string): Promise<Quote> {
  const room = await getRoom(roomId);
  if (!room) throw new Error("Room not found");
  const seasonal = await listSeasonal(roomId);
  return quoteStay(room, seasonal, checkIn, checkOut);
}

function makeCode(): string {
  return makeBookingCode("LC");
}

export async function createReservation(input: {
  roomId: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guests: number;
  checkIn: string;
  checkOut: string;
  specialRequests: string;
  guestOrigin?: string;
  source?: string;
  status?: ReservationStatus;
}): Promise<Reservation> {
  if (!input.guestName.trim()) throw new Error("Guest name is required");
  const room = await getRoom(input.roomId);
  if (!room) throw new Error("Room not found");
  if (room.status !== "active" && input.source !== "manual") {
    throw new Error("This room is not open for booking");
  }
  if (!isISODate(input.checkIn) || !isISODate(input.checkOut) || input.checkOut <= input.checkIn) {
    throw new Error("Choose a valid check-in and check-out");
  }
  if (input.checkIn < todayISO() && input.source !== "manual") {
    throw new Error("Check-in cannot be in the past");
  }
  const nights = nightsBetween(input.checkIn, input.checkOut);
  if (nights < room.min_nights) throw new Error(`This room requires at least ${room.min_nights} nights`);
  if (input.guests < 1 || input.guests > room.max_guests) {
    throw new Error(`This room sleeps up to ${room.max_guests} guests`);
  }
  const quote = await getQuote(room.id, input.checkIn, input.checkOut);
  const status = input.status ?? (room.instant_book || input.source === "manual" ? "confirmed" : "pending");

  return withTransaction(async (query) => {
    await query("select id from rooms where id = $1 for update", [room.id]);
    const clash = await query<{ id: number }>(
      `select id from reservations
       where room_id = $1 and status = any($2::text[]) and check_in < $4::date and check_out > $3::date
       union all
       select id from calendar_blocks
       where room_id = $1 and start_date < $4::date and end_date > $3::date`,
      [room.id, OCCUPYING, input.checkIn, input.checkOut],
    );
    if (clash.rows.length) throw new Error("Those dates are no longer available");

    let code = makeCode();
    for (let i = 0; i < 5; i += 1) {
      const existing = await query("select id from reservations where confirmation_code = $1", [code]);
      if (!existing.rows.length) break;
      code = makeCode();
    }

    const inserted = await query<Record<string, unknown>>(
      `insert into reservations (
        room_id, confirmation_code, guest_name, guest_email, guest_phone, guests,
        check_in, check_out, status, nightly_subtotal, discount_amount, cleaning_fee, total,
        special_requests, source, guest_origin
      ) values ($1,$2,$3,$4,$5,$6,$7::date,$8::date,$9,$10,$11,$12,$13,$14,$15,$16)
      returning *, check_in::text as check_in, check_out::text as check_out`,
      [
        room.id,
        code,
        input.guestName,
        input.guestEmail,
        input.guestPhone,
        input.guests,
        input.checkIn,
        input.checkOut,
        status,
        quote.nightlySubtotal,
        quote.discountAmount,
        quote.cleaningFee,
        quote.total,
        input.specialRequests,
        input.source ?? "guest",
        input.guestOrigin || "international",
      ],
    );
    const reservation = mapReservation(inserted.rows[0]);
    if (status === "confirmed" || status === "checked_in") {
      await ensureTurnover(query, reservation);
    }
    return { ...reservation, room_name: room.name, property_name: room.property_name, check_in_instructions: room.check_in_instructions };
  }).then(async (reservation) => {
    const { issueAccessForReservation } = await import("./access");
    const { recordOrlandoReferral } = await import("./partner");
    if (reservation.status === "confirmed" || reservation.status === "checked_in" || reservation.status === "pending") {
      reservation.access_pin = await issueAccessForReservation(reservation);
    }
    await recordOrlandoReferral(reservation.confirmation_code, reservation.guest_name, reservation.total, reservation.guest_origin);
    const { syncStayAutomation } = await import("./automations");
    await syncStayAutomation(reservation.confirmation_code);
    return reservation;
  });
}

async function ensureTurnover(
  query: <T>(text: string, params?: unknown[]) => Promise<{ rows: T[] }>,
  reservation: Reservation,
) {
  for (const task of ["clean", "linens", "restock", "inspect"]) {
    await query(
      `insert into housekeeping_tasks (room_id, reservation_id, task_type, due_date, status)
       values ($1, $2, $3, $4::date, 'todo')
       on conflict (reservation_id, task_type) do nothing`,
      [reservation.room_id, reservation.id, task, reservation.check_out],
    );
  }
}

export async function lookupReservation(code: string, email?: string): Promise<Reservation | null> {
  const rows = await sql<Record<string, unknown>>(
    `select res.*, res.check_in::text as check_in, res.check_out::text as check_out,
            r.name as room_name, r.check_in_instructions, p.name as property_name
     from reservations res
     join rooms r on r.id = res.room_id
     join properties p on p.id = r.property_id
     where upper(res.confirmation_code) = upper($1)
       and ($2 = '' or lower(res.guest_email) = lower($2))`,
    [code.trim(), email?.trim() ?? ""],
  );
  if (!rows[0]) return null;
  const reservation = mapReservation(rows[0]);
  const { accessForReservation } = await import("./access");
  const access = await accessForReservation(reservation);
  reservation.access_pin = access.pin;
  return reservation;
}

export async function cancelReservationByCode(code: string, email?: string): Promise<Reservation> {
  const reservation = await lookupReservation(code, email);
  if (!reservation) throw new Error("No booking found for that code");
  if (reservation.status === "canceled") return reservation;
  if (reservation.status === "checked_in" || reservation.status === "checked_out" || reservation.status === "completed") {
    throw new Error("This stay can no longer be canceled online");
  }
  await sql("update reservations set status = 'canceled' where id = $1", [reservation.id]);
  const { revokeAccess } = await import("./access");
  await revokeAccess(reservation.id);
  return { ...reservation, status: "canceled" };
}

export async function listReservations(status?: string): Promise<Reservation[]> {
  const params: unknown[] = [];
  let where = "";
  if (status && status !== "all") {
    params.push(status);
    where = "where res.status = $1";
  }
  const rows = await sql<Record<string, unknown>>(
    `select res.*, res.check_in::text as check_in, res.check_out::text as check_out,
            r.name as room_name, p.name as property_name, r.check_in_instructions
     from reservations res
     join rooms r on r.id = res.room_id
     join properties p on p.id = r.property_id
     ${where}
     order by res.check_in desc, res.id desc`,
    params,
  );
  return rows.map(mapReservation);
}

export async function updateReservation(
  id: number,
  patch: { status?: ReservationStatus; host_notes?: string },
): Promise<Reservation> {
  const current = (await listReservations()).find((item) => item.id === id);
  if (!current) throw new Error("Reservation not found");
  const nextStatus = patch.status ?? current.status;
  if (patch.status && OCCUPYING.includes(patch.status)) {
    const free = await isRangeFree(current.room_id, current.check_in, current.check_out, current.id);
    if (!free) throw new Error("Those dates conflict with another booking or block");
  }
  await sql(
    `update reservations
     set status = $2, host_notes = coalesce($3, host_notes)
     where id = $1`,
    [id, nextStatus, patch.host_notes ?? null],
  );
  const updated = (await listReservations()).find((item) => item.id === id);
  if (!updated) throw new Error("Reservation not found");
  if (updated.status === "confirmed" || updated.status === "checked_in") {
    await withTransaction(async (query) => {
      await ensureTurnover(query, updated);
    });
    const { issueAccessForReservation } = await import("./access");
    updated.access_pin = await issueAccessForReservation(updated);
  }
  if (updated.status === "canceled") {
    const { revokeAccess } = await import("./access");
    await revokeAccess(updated.id);
  }
  if (updated.status === "checked_out" || updated.status === "completed") {
    const { dispatchCheckoutCleaning } = await import("./cleaning");
    await sql("update reservations set checked_out_at = coalesce(checked_out_at, now()) where id = $1", [updated.id]);
    await dispatchCheckoutCleaning(updated);
  }
  const { syncStayAutomation } = await import("./automations");
  await syncStayAutomation(updated.confirmation_code);
  return updated;
}

export async function guestCheckout(code: string, email?: string): Promise<Reservation> {
  const reservation = await lookupReservation(code, email);
  if (!reservation) throw new Error("No booking found for that code");
  if (reservation.status !== "checked_in" && reservation.status !== "confirmed") {
    throw new Error("This stay is not ready for checkout");
  }
  return updateReservation(reservation.id, { status: "checked_out" });
}

export async function updateRoomInstructions(roomId: number, instructions: string) {
  await sql("update rooms set check_in_instructions = $2 where id = $1", [roomId, instructions]);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60) || "stay";
}

export async function createProperty(input: Partial<Property> & { name: string }): Promise<Property> {
  let slug = slugify(input.slug || input.name);
  const existing = await sql("select id from properties where slug = $1", [slug]);
  if (existing.length) slug = `${slug}-${Date.now().toString().slice(-4)}`;
  const rows = await sql<Record<string, unknown>>(
    `insert into properties (name, slug, property_type, tagline, description, address, city, region, country, photos, amenities, house_rules)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11::jsonb,$12::jsonb)
     returning *`,
    [
      input.name.trim(),
      slug,
      input.property_type || "house",
      input.tagline || "",
      input.description || "",
      input.address || "",
      input.city || "",
      input.region || "",
      input.country || "United States",
      JSON.stringify(input.photos?.length ? input.photos : ["/images/mediterranean.jpg"]),
      JSON.stringify(input.amenities ?? []),
      JSON.stringify(input.house_rules ?? []),
    ],
  );
  return mapProperty(rows[0]);
}

export async function updateProperty(id: number, input: Partial<Property>): Promise<Property> {
  const current = await getPropertyById(id);
  if (!current) throw new Error("Property not found");
  const next = { ...current };
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) (next as Record<string, unknown>)[key] = value;
  }
  const rows = await sql<Record<string, unknown>>(
    `update properties set
      name=$2, property_type=$3, tagline=$4, description=$5, address=$6, city=$7, region=$8, country=$9,
      photos=$10::jsonb, amenities=$11::jsonb, house_rules=$12::jsonb
     where id=$1 returning *`,
    [
      id,
      next.name,
      next.property_type,
      next.tagline,
      next.description,
      next.address,
      next.city,
      next.region,
      next.country,
      JSON.stringify(next.photos),
      JSON.stringify(next.amenities),
      JSON.stringify(next.house_rules),
    ],
  );
  return mapProperty(rows[0]);
}

export async function createRoom(input: Partial<Room> & { property_id: number; name: string }): Promise<Room> {
  let slug = slugify(input.slug || input.name);
  const existing = await sql("select id from rooms where property_id = $1 and slug = $2", [input.property_id, slug]);
  if (existing.length) slug = `${slug}-${Date.now().toString().slice(-4)}`;
  const rows = await sql<Record<string, unknown>>(
    `insert into rooms (
      property_id, name, slug, room_type, status, description, bed_setup, bedrooms, bathrooms, max_guests,
      photos, amenities, base_rate, weekend_rate, cleaning_fee, min_nights, stay_discount_nights,
      stay_discount_percent, weekly_discount_percent, instant_book, check_in_instructions, upgrade_budget, sort_order
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)
    returning id`,
    [
      input.property_id,
      input.name.trim(),
      slug,
      input.room_type || "private_room",
      input.status || "owner",
      input.description || "",
      input.bed_setup || "Queen bed",
      input.bedrooms ?? 1,
      input.bathrooms ?? 1,
      input.max_guests ?? 2,
      JSON.stringify(input.photos?.length ? input.photos : ["/images/garden-detail.jpg"]),
      JSON.stringify(input.amenities ?? []),
      input.base_rate ?? 140,
      input.weekend_rate ?? 170,
      input.cleaning_fee ?? 50,
      input.min_nights ?? 2,
      input.stay_discount_nights ?? 5,
      input.stay_discount_percent ?? 8,
      input.weekly_discount_percent ?? 12,
      input.instant_book ?? true,
      input.check_in_instructions || "",
      input.upgrade_budget ?? 0,
      input.sort_order ?? 10,
    ],
  );
  const room = await getRoom(num(rows[0].id));
  if (!room) throw new Error("Room could not be created");
  return room;
}

export async function updateRoom(id: number, input: Partial<Room>): Promise<Room> {
  const current = await getRoom(id);
  if (!current) throw new Error("Room not found");
  const next = { ...current };
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) (next as Record<string, unknown>)[key] = value;
  }
  await sql(
    `update rooms set
      name=$2, room_type=$3, status=$4, description=$5, bed_setup=$6, bedrooms=$7, bathrooms=$8, max_guests=$9,
      photos=$10::jsonb, amenities=$11::jsonb, base_rate=$12, weekend_rate=$13, cleaning_fee=$14, min_nights=$15,
      stay_discount_nights=$16, stay_discount_percent=$17, weekly_discount_percent=$18, instant_book=$19,
      check_in_instructions=$20, upgrade_budget=$21, sort_order=$22
     where id=$1`,
    [
      id,
      next.name,
      next.room_type,
      next.status,
      next.description,
      next.bed_setup,
      next.bedrooms,
      next.bathrooms,
      next.max_guests,
      JSON.stringify(next.photos),
      JSON.stringify(next.amenities),
      next.base_rate,
      next.weekend_rate,
      next.cleaning_fee,
      next.min_nights,
      next.stay_discount_nights,
      next.stay_discount_percent,
      next.weekly_discount_percent,
      next.instant_book,
      next.check_in_instructions,
      next.upgrade_budget,
      next.sort_order,
    ],
  );
  const room = await getRoom(id);
  if (!room) throw new Error("Room not found");
  return room;
}

export async function listBlocks(): Promise<CalendarBlock[]> {
  const rows = await sql<Record<string, unknown>>(
    "select id, room_id, start_date::text, end_date::text, reason from calendar_blocks order by start_date",
  );
  return rows.map((row) => ({
    id: num(row.id),
    room_id: num(row.room_id),
    start_date: String(row.start_date).slice(0, 10),
    end_date: String(row.end_date).slice(0, 10),
    reason: String(row.reason),
  }));
}

export async function createBlock(roomId: number, start: string, end: string, reason: string): Promise<CalendarBlock> {
  if (!isISODate(start) || !isISODate(end) || end <= start) throw new Error("Choose a valid block range");
  const free = await isRangeFree(roomId, start, end);
  if (!free) throw new Error("Those dates already have a booking or block");
  const rows = await sql<Record<string, unknown>>(
    `insert into calendar_blocks (room_id, start_date, end_date, reason)
     values ($1, $2::date, $3::date, $4)
     returning id, room_id, start_date::text, end_date::text, reason`,
    [roomId, start, end, reason || "Blocked"],
  );
  return {
    id: num(rows[0].id),
    room_id: num(rows[0].room_id),
    start_date: String(rows[0].start_date).slice(0, 10),
    end_date: String(rows[0].end_date).slice(0, 10),
    reason: String(rows[0].reason),
  };
}

export async function deleteBlock(id: number) {
  await sql("delete from calendar_blocks where id = $1", [id]);
}

export async function calendarPayload(start: string, end: string) {
  const rooms = await listRooms();
  const reservations = await listReservations();
  const blocks = await listBlocks();
  return {
    start,
    end,
    rooms,
    reservations: reservations.filter(
      (item) => item.status !== "canceled" && rangesOverlap(item.check_in, item.check_out, start, end),
    ),
    blocks: blocks.filter((item) => rangesOverlap(item.start_date, item.end_date, start, end)),
  };
}

export async function listUpgradeTasks(roomId?: number): Promise<UpgradeTask[]> {
  const rows = roomId
    ? await sql<Record<string, unknown>>(
        "select * from upgrade_tasks where room_id = $1 order by sort_order, id",
        [roomId],
      )
    : await sql<Record<string, unknown>>("select * from upgrade_tasks order by room_id, sort_order, id");
  return rows.map((row) => ({
    id: num(row.id),
    room_id: num(row.room_id),
    title: String(row.title),
    cost: num(row.cost),
    done: Boolean(row.done),
    sort_order: num(row.sort_order),
  }));
}

export async function updateUpgradeTask(id: number, patch: { done?: boolean; title?: string; cost?: number }) {
  await sql(
    `update upgrade_tasks
     set done = coalesce($2, done), title = coalesce($3, title), cost = coalesce($4, cost)
     where id = $1`,
    [id, patch.done ?? null, patch.title ?? null, patch.cost ?? null],
  );
}

export async function addUpgradeTask(roomId: number, title: string, cost: number) {
  await sql("insert into upgrade_tasks (room_id, title, cost, done, sort_order) values ($1,$2,$3,false,99)", [
    roomId,
    title,
    cost,
  ]);
}

export async function addSeasonalRate(input: Omit<SeasonalRate, "id">) {
  if (!isISODate(input.start_date) || !isISODate(input.end_date) || input.end_date < input.start_date) {
    throw new Error("Choose a valid seasonal window");
  }
  await sql(
    `insert into seasonal_rates (room_id, name, start_date, end_date, nightly_rate, weekend_rate)
     values ($1,$2,$3::date,$4::date,$5,$6)`,
    [input.room_id, input.name, input.start_date, input.end_date, input.nightly_rate, input.weekend_rate],
  );
}

export async function deleteSeasonalRate(id: number) {
  await sql("delete from seasonal_rates where id = $1", [id]);
}

export async function listHousekeeping(): Promise<HousekeepingTask[]> {
  const due = await listReservations();
  for (const reservation of due) {
    if (["confirmed", "checked_in", "checked_out", "completed"].includes(reservation.status)) {
      await withTransaction(async (query) => {
        await ensureTurnover(query, reservation);
      });
    }
  }
  const rows = await sql<Record<string, unknown>>(
    `select h.*, h.due_date::text as due_date, r.name as room_name, res.guest_name
     from housekeeping_tasks h
     join rooms r on r.id = h.room_id
     left join reservations res on res.id = h.reservation_id
     order by h.due_date, r.sort_order, h.task_type`,
  );
  return rows.map((row) => ({
    id: num(row.id),
    room_id: num(row.room_id),
    reservation_id: row.reservation_id == null ? null : num(row.reservation_id),
    task_type: String(row.task_type),
    due_date: String(row.due_date).slice(0, 10),
    status: String(row.status) as TaskStatus,
    notes: String(row.notes ?? ""),
    room_name: String(row.room_name),
    guest_name: row.guest_name ? String(row.guest_name) : undefined,
  }));
}

export async function updateHousekeeping(id: number, patch: { status?: TaskStatus; notes?: string }) {
  await sql(
    `update housekeeping_tasks set status = coalesce($2, status), notes = coalesce($3, notes) where id = $1`,
    [id, patch.status ?? null, patch.notes ?? null],
  );
}

export async function getGrowthSettings() {
  const rows = await sql<Record<string, unknown>>("select * from growth_settings where id = 1");
  const row = rows[0];
  return {
    next_property_name: String(row?.next_property_name ?? "Next property"),
    target_amount: num(row?.target_amount ?? 0),
    cash_on_hand: num(row?.cash_on_hand ?? 0),
    monthly_operating: num(row?.monthly_operating ?? 0),
    notes: String(row?.notes ?? ""),
  };
}

export async function updateGrowthSettings(input: {
  next_property_name?: string;
  target_amount?: number;
  cash_on_hand?: number;
  monthly_operating?: number;
  notes?: string;
}) {
  const current = await getGrowthSettings();
  await sql(
    `update growth_settings set
      next_property_name=$1, target_amount=$2, cash_on_hand=$3, monthly_operating=$4, notes=$5
     where id=1`,
    [
      input.next_property_name ?? current.next_property_name,
      input.target_amount ?? current.target_amount,
      input.cash_on_hand ?? current.cash_on_hand,
      input.monthly_operating ?? current.monthly_operating,
      input.notes ?? current.notes,
    ],
  );
  return getGrowthSettings();
}

export async function analytics() {
  const rooms = await listRooms();
  const reservations = await listReservations();
  const tasks = await listUpgradeTasks();
  const growth = await getGrowthSettings();
  const activeRooms = rooms.filter((room) => room.status === "active");
  const start = addDays(todayISO(), -89);
  const end = addDays(todayISO(), 1);
  const windowNights = nightsBetween(start, end);
  const recognized = reservations.filter((item) =>
    ["confirmed", "checked_in", "checked_out", "completed"].includes(item.status),
  );
  const inWindow = recognized.filter((item) => rangesOverlap(item.check_in, item.check_out, start, end));

  let bookedNights = 0;
  let roomRevenue = 0;
  let grossRevenue = 0;
  for (const item of inWindow) {
    const overlapStart = item.check_in > start ? item.check_in : start;
    const overlapEnd = item.check_out < end ? item.check_out : end;
    const nights = Math.max(0, nightsBetween(overlapStart, overlapEnd));
    const stayNights = Math.max(1, nightsBetween(item.check_in, item.check_out));
    bookedNights += nights;
    roomRevenue += ((item.nightly_subtotal - item.discount_amount) / stayNights) * nights;
    grossRevenue += (item.total / stayNights) * nights;
  }
  const available = Math.max(1, activeRooms.length * windowNights);
  const occupancy = bookedNights / available;
  const adr = bookedNights ? roomRevenue / bookedNights : 0;
  const revpar = roomRevenue / available;
  const upgradeSpent = tasks.filter((task) => task.done).reduce((sum, task) => sum + task.cost, 0);
  const upgradeBudget = rooms.reduce((sum, room) => sum + room.upgrade_budget, 0);
  const operating = growth.monthly_operating * 3;
  const netCashFlow = grossRevenue - operating - upgradeSpent;
  const saved = growth.cash_on_hand + Math.max(0, netCashFlow);
  const progress = growth.target_amount ? Math.min(1, saved / growth.target_amount) : 0;

  const roomPerformance = rooms.map((room) => {
    const stays = recognized.filter((item) => item.room_id === room.id);
    const revenue = stays.reduce((sum, item) => sum + item.total, 0);
    const spent = tasks.filter((task) => task.room_id === room.id && task.done).reduce((sum, task) => sum + task.cost, 0);
    return {
      room,
      stays: stays.length,
      revenue,
      upgradeSpent: spent,
      roi: spent ? (revenue - spent) / spent : null,
    };
  });

  return {
    occupancy,
    adr,
    revpar,
    bookedNights,
    availableNights: available,
    grossRevenue,
    roomRevenue,
    upgradeSpent,
    upgradeBudget,
    operating,
    netCashFlow,
    saved,
    progress,
    growth,
    roomPerformance,
    upcoming: reservations.filter((item) => item.status === "confirmed" || item.status === "pending").slice(0, 6),
    activeRooms: activeRooms.length,
    totalRooms: rooms.length,
  };
}

export async function hostOverview() {
  const [properties, rooms, reservations, stats] = await Promise.all([
    listProperties(),
    listRooms(),
    listReservations(),
    analytics(),
  ]);
  return { properties, rooms, reservations, stats };
}
