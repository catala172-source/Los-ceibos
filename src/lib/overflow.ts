import { makeBookingCode } from "./codes";
import { sql } from "./db";
import { isISODate, nightsBetween } from "./dates";
import { num } from "./money";
import { isRangeFree, listRooms } from "./store";
import { upsertGuestProfile, type GuestProfileInput } from "./crm";

export type OverflowOption = {
  id: number;
  kind: string;
  name: string;
  city: string;
  country: string;
  summary: string;
  nightly_rate: number;
  photo: string;
  property_id: number | null;
  property_slug: string | null;
};

function mapOption(row: Record<string, unknown>): OverflowOption {
  return {
    id: num(row.id),
    kind: String(row.kind),
    name: String(row.name),
    city: String(row.city),
    country: String(row.country),
    summary: String(row.summary ?? ""),
    nightly_rate: num(row.nightly_rate),
    photo: String(row.photo ?? ""),
    property_id: row.property_id == null ? null : num(row.property_id),
    property_slug: row.property_slug ? String(row.property_slug) : null,
  };
}

export async function orlandoFullyBooked(checkIn: string, checkOut: string) {
  const rooms = await listRooms({ activeOnly: true });
  const orlando = rooms.filter((room) => room.property_slug === "los-ceibos-orlando");
  if (!orlando.length) return true;
  for (const room of orlando) {
    if (await isRangeFree(room.id, checkIn, checkOut)) return false;
  }
  return true;
}

export async function listOverflowOptions(checkIn?: string, checkOut?: string) {
  const rows = await sql<Record<string, unknown>>(
    `select i.*, p.slug as property_slug
     from overflow_inventory i
     left join properties p on p.id = i.property_id
     where i.active = true
     order by i.kind, i.id`,
  );
  const options = rows.map(mapOption);
  if (!checkIn || !checkOut) return options;
  const available: OverflowOption[] = [];
  for (const option of options) {
    if (option.kind === "network_home" && option.property_id) {
      const rooms = await listRooms({ propertyId: option.property_id, activeOnly: true });
      let free = false;
      for (const room of rooms) {
        if (await isRangeFree(room.id, checkIn, checkOut)) free = true;
      }
      if (!free) continue;
    }
    available.push(option);
  }
  return available;
}

export async function createOverflowReferral(
  input: GuestProfileInput & {
    inventoryId: number;
    checkIn: string;
    checkOut: string;
    guests: number;
    notes: string;
  },
) {
  if (!input.name.trim() || !input.email.trim()) throw new Error("Name and email are required");
  if (!isISODate(input.checkIn) || !isISODate(input.checkOut) || input.checkOut <= input.checkIn) {
    throw new Error("Choose valid dates");
  }
  if (!(await orlandoFullyBooked(input.checkIn, input.checkOut))) {
    throw new Error("Orlando still has an open room for those dates");
  }
  const rows = await sql<Record<string, unknown>>(
    `select i.*, p.slug as property_slug
     from overflow_inventory i
     left join properties p on p.id = i.property_id
     where i.id = $1 and i.active = true`,
    [input.inventoryId],
  );
  if (!rows[0]) throw new Error("Overflow option is not available");
  const option = mapOption(rows[0]);
  if (option.kind === "network_home" && option.property_id) {
    const rooms = await listRooms({ propertyId: option.property_id, activeOnly: true });
    let free = false;
    for (const room of rooms) {
      if (await isRangeFree(room.id, input.checkIn, input.checkOut)) free = true;
    }
    if (!free) throw new Error("That network home is not free for those dates");
  }
  const nights = Math.max(1, nightsBetween(input.checkIn, input.checkOut));
  const total = option.nightly_rate * nights;
  const code = makeBookingCode("OV");
  const inserted = await sql<Record<string, unknown>>(
    `insert into overflow_referrals (
      inventory_id, confirmation_code, guest_name, guest_email, guest_phone, guest_origin,
      check_in, check_out, guests, total, status, notes
    ) values ($1,$2,$3,$4,$5,$6,$7::date,$8::date,$9,$10,'referred',$11)
    returning *, check_in::text as check_in, check_out::text as check_out`,
    [
      option.id,
      code,
      input.name,
      input.email,
      input.phone ?? "",
      input.guestOrigin ?? "international",
      input.checkIn,
      input.checkOut,
      input.guests,
      total,
      input.notes,
    ],
  );
  await upsertGuestProfile(input);
  const commission = Math.round(total * 0.1 * 100) / 100;
  await sql(
    `insert into partner_ledger (direction, reference_code, guest_name, gross_amount, commission_rate, commission_amount, partner_name, status)
     values ('overflow',$1,$2,$3,10,$4,$5,'accrued')`,
    [code, input.name, total, commission, option.name],
  );
  return {
    confirmation_code: code,
    inventory: option,
    total,
    check_in: String(inserted[0].check_in).slice(0, 10),
    check_out: String(inserted[0].check_out).slice(0, 10),
    status: "referred",
  };
}

export async function listOverflowReferrals() {
  const rows = await sql<Record<string, unknown>>(
    `select r.*, r.check_in::text as check_in, r.check_out::text as check_out, i.name as inventory_name, i.kind
     from overflow_referrals r
     join overflow_inventory i on i.id = r.inventory_id
     order by r.id desc`,
  );
  return rows.map((row) => ({
    id: num(row.id),
    confirmation_code: String(row.confirmation_code),
    guest_name: String(row.guest_name),
    inventory_name: String(row.inventory_name),
    kind: String(row.kind),
    check_in: String(row.check_in).slice(0, 10),
    check_out: String(row.check_out).slice(0, 10),
    total: num(row.total),
    status: String(row.status),
  }));
}

export async function lookupOverflow(code: string, email?: string) {
  const rows = await sql<Record<string, unknown>>(
    `select r.*, r.check_in::text as check_in, r.check_out::text as check_out, i.name as inventory_name
     from overflow_referrals r join overflow_inventory i on i.id = r.inventory_id
     where upper(r.confirmation_code) = upper($1)
       and ($2 = '' or lower(r.guest_email) = lower($2))`,
    [code.trim(), email?.trim() ?? ""],
  );
  if (!rows[0]) return null;
  return {
    confirmation_code: String(rows[0].confirmation_code),
    guest_name: String(rows[0].guest_name),
    room_name: String(rows[0].inventory_name),
    property_name: String(rows[0].inventory_name),
    check_in: String(rows[0].check_in).slice(0, 10),
    check_out: String(rows[0].check_out).slice(0, 10),
    total: num(rows[0].total),
    status: String(rows[0].status),
    guests: num(rows[0].guests),
  };
}
