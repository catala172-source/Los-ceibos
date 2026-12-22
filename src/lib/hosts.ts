import { sql } from "./db";
import { num } from "./money";
import { createProperty, createRoom, updateRoom } from "./store";

export type HostApplication = {
  id: number;
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  city: string;
  country: string;
  property_name: string;
  property_type: string;
  rooms_count: number;
  availability_notes: string;
  preferred_language: string;
  status: string;
  property_id: number | null;
  review_notes: string;
};

function mapApp(row: Record<string, unknown>): HostApplication {
  return {
    id: num(row.id),
    name: String(row.name),
    email: String(row.email),
    phone: String(row.phone ?? ""),
    whatsapp: String(row.whatsapp ?? ""),
    city: String(row.city ?? ""),
    country: String(row.country ?? ""),
    property_name: String(row.property_name),
    property_type: String(row.property_type),
    rooms_count: num(row.rooms_count),
    availability_notes: String(row.availability_notes ?? ""),
    preferred_language: String(row.preferred_language ?? "en"),
    status: String(row.status),
    property_id: row.property_id == null ? null : num(row.property_id),
    review_notes: String(row.review_notes ?? ""),
  };
}

export async function submitHostApplication(input: {
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  city: string;
  country: string;
  propertyName: string;
  propertyType: string;
  roomsCount: number;
  availabilityNotes: string;
  preferredLanguage: string;
}) {
  if (!input.name.trim() || !input.email.trim() || !input.propertyName.trim()) {
    throw new Error("Name, email, and property name are required");
  }
  const rows = await sql<Record<string, unknown>>(
    `insert into host_applications (
      name, email, phone, whatsapp, city, country, property_name, property_type, rooms_count,
      availability_notes, preferred_language, status
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'pending')
    returning *`,
    [
      input.name,
      input.email.toLowerCase(),
      input.phone,
      input.whatsapp || input.phone,
      input.city,
      input.country,
      input.propertyName,
      input.propertyType || "house",
      Math.min(8, Math.max(1, input.roomsCount || 1)),
      input.availabilityNotes,
      input.preferredLanguage === "es" ? "es" : "en",
    ],
  );
  return mapApp(rows[0]);
}

export async function listHostApplications() {
  const rows = await sql<Record<string, unknown>>("select * from host_applications order by id desc");
  return rows.map(mapApp);
}

async function enrollLocks(propertyId: number) {
  const existingFront = await sql("select id from smart_locks where property_id = $1 and lock_kind = 'front_door'", [
    propertyId,
  ]);
  if (!existingFront.length) {
    await sql(
      `insert into smart_locks (property_id, room_id, name, lock_kind, provider, online, face_enabled)
       values ($1, null, 'Front door', 'front_door', 'simulated', true, false)`,
      [propertyId],
    );
  }
  const rooms = await sql<{ id: number; name: string }>("select id, name from rooms where property_id = $1", [propertyId]);
  for (const room of rooms) {
    const existing = await sql("select id from smart_locks where room_id = $1", [room.id]);
    if (!existing.length) {
      await sql(
        `insert into smart_locks (property_id, room_id, name, lock_kind, provider, online, face_enabled)
         values ($1,$2,$3,'room_handle','simulated', true, false)`,
        [propertyId, room.id, `${room.name} handle`],
      );
    }
  }
}

export async function reviewHostApplication(id: number, status: "approved" | "paused" | "declined", reviewNotes: string) {
  const rows = await sql<Record<string, unknown>>("select * from host_applications where id = $1", [id]);
  if (!rows[0]) throw new Error("Application not found");
  const app = mapApp(rows[0]);

  if (status === "approved") {
    let propertyId = app.property_id;
    if (!propertyId) {
      const property = await createProperty({
        name: app.property_name,
        property_type: app.property_type,
        tagline: `Authorized Los Ceibos network home in ${app.city || "the partner network"}.`,
        description: app.availability_notes || "Vetted homeowner listing on the Los Ceibos network.",
        city: app.city,
        country: app.country || "United States",
        photos: ["/images/casa-living.jpg", "/images/garden-detail.jpg"],
        amenities: ["Smart-lock entry", "Wifi", "Authorized host"],
        house_rules: ["Check-in with the stay PIN", "Follow the host calendar"],
      });
      propertyId = property.id;
      await sql("update properties set host_application_id = $2, network_status = 'authorized' where id = $1", [
        propertyId,
        app.id,
      ]);
      for (let index = 1; index <= app.rooms_count; index += 1) {
        await createRoom({
          property_id: propertyId,
          name: `${app.property_name} · Room ${index}`,
          status: "active",
          room_type: "private_room",
          description: "Authorized network room with the same PIN and cleaning automation as the Orlando sucursal.",
          base_rate: 135,
          weekend_rate: 165,
        });
      }
    } else {
      const rooms = await sql<{ id: number }>("select id from rooms where property_id = $1", [propertyId]);
      for (const room of rooms) await updateRoom(room.id, { status: "active" });
      await sql("update properties set network_status = 'authorized' where id = $1", [propertyId]);
    }
    await enrollLocks(propertyId);
    const rate = await sql<{ base_rate: string }>(
      "select base_rate from rooms where property_id = $1 order by id limit 1",
      [propertyId],
    );
    const existingOverflow = await sql("select id from overflow_inventory where property_id = $1", [propertyId]);
    if (!existingOverflow.length) {
      await sql(
        `insert into overflow_inventory (kind, name, city, country, summary, nightly_rate, photo, property_id, active)
         values ('network_home',$1,$2,$3,$4,$5,'/images/casa-living.jpg',$6,true)`,
        [
          app.property_name,
          app.city,
          app.country || "United States",
          "Authorized network home available when the Orlando sucursal is full.",
          Number(rate[0]?.base_rate ?? 135),
          propertyId,
        ],
      );
    } else {
      await sql("update overflow_inventory set active = true where property_id = $1", [propertyId]);
    }
    await sql(
      "update host_applications set status = 'approved', property_id = $2, review_notes = $3 where id = $1",
      [id, propertyId, reviewNotes],
    );
  } else if (status === "paused") {
    if (app.property_id) {
      const rooms = await sql<{ id: number }>("select id from rooms where property_id = $1", [app.property_id]);
      for (const room of rooms) await updateRoom(room.id, { status: "inactive" });
      await sql("update properties set network_status = 'paused' where id = $1", [app.property_id]);
      await sql("update overflow_inventory set active = false where property_id = $1", [app.property_id]);
    }
    await sql("update host_applications set status = 'paused', review_notes = $2 where id = $1", [id, reviewNotes]);
  } else {
    await sql("update host_applications set status = 'declined', review_notes = $2 where id = $1", [id, reviewNotes]);
  }

  const updated = await sql<Record<string, unknown>>("select * from host_applications where id = $1", [id]);
  return mapApp(updated[0]);
}
