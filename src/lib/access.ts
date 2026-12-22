import { randomInt } from "node:crypto";
import { sql } from "./db";
import { getLockProvider } from "./locks/adapter";
import { num } from "./money";
import type { Reservation } from "./types";

export type SmartLock = {
  id: number;
  property_id: number;
  room_id: number | null;
  name: string;
  lock_kind: string;
  provider: string;
  online: boolean;
  face_enabled: boolean;
  room_name?: string;
};

export type AccessCredential = {
  id: number;
  reservation_id: number;
  lock_id: number;
  pin: string;
  valid_from: string;
  valid_to: string;
  status: string;
  lock_name?: string;
};

export type AccessAudit = {
  id: number;
  lock_id: number | null;
  reservation_id: number | null;
  event_type: string;
  detail: string;
  created_at: string;
  lock_name?: string;
};

function makePin() {
  return String(randomInt(100000, 999999));
}

export async function listLocks(): Promise<SmartLock[]> {
  const rows = await sql<Record<string, unknown>>(
    `select s.*, r.name as room_name
     from smart_locks s
     left join rooms r on r.id = s.room_id
     order by s.lock_kind, s.id`,
  );
  return rows.map((row) => ({
    id: num(row.id),
    property_id: num(row.property_id),
    room_id: row.room_id == null ? null : num(row.room_id),
    name: String(row.name),
    lock_kind: String(row.lock_kind),
    provider: String(row.provider),
    online: Boolean(row.online),
    face_enabled: Boolean(row.face_enabled),
    room_name: row.room_name ? String(row.room_name) : undefined,
  }));
}

export async function listCredentials(reservationId?: number): Promise<AccessCredential[]> {
  const rows = reservationId
    ? await sql<Record<string, unknown>>(
        `select c.*, c.valid_from::text, c.valid_to::text, s.name as lock_name
         from access_credentials c join smart_locks s on s.id = c.lock_id
         where c.reservation_id = $1 order by c.id`,
        [reservationId],
      )
    : await sql<Record<string, unknown>>(
        `select c.*, c.valid_from::text, c.valid_to::text, s.name as lock_name
         from access_credentials c join smart_locks s on s.id = c.lock_id
         order by c.id desc limit 80`,
      );
  return rows.map((row) => ({
    id: num(row.id),
    reservation_id: num(row.reservation_id),
    lock_id: num(row.lock_id),
    pin: String(row.pin),
    valid_from: String(row.valid_from),
    valid_to: String(row.valid_to),
    status: String(row.status),
    lock_name: row.lock_name ? String(row.lock_name) : undefined,
  }));
}

export async function listAudit(): Promise<AccessAudit[]> {
  const rows = await sql<Record<string, unknown>>(
    `select a.*, a.created_at::text, s.name as lock_name
     from access_audit a
     left join smart_locks s on s.id = a.lock_id
     order by a.id desc limit 60`,
  );
  return rows.map((row) => ({
    id: num(row.id),
    lock_id: row.lock_id == null ? null : num(row.lock_id),
    reservation_id: row.reservation_id == null ? null : num(row.reservation_id),
    event_type: String(row.event_type),
    detail: String(row.detail ?? ""),
    created_at: String(row.created_at),
    lock_name: row.lock_name ? String(row.lock_name) : undefined,
  }));
}

async function audit(lockId: number | null, reservationId: number | null, eventType: string, detail: string) {
  await sql(
    "insert into access_audit (lock_id, reservation_id, event_type, detail) values ($1,$2,$3,$4)",
    [lockId, reservationId, eventType, detail],
  );
}

export async function issueAccessForReservation(reservation: Reservation) {
  if (!["confirmed", "checked_in", "pending"].includes(reservation.status)) return reservation.access_pin || "";
  const existing = await listCredentials(reservation.id);
  if (existing.some((item) => item.status === "active") && reservation.access_pin) {
    return reservation.access_pin;
  }
  const pin = reservation.access_pin || makePin();
  const roomRows = await sql<{ property_id: number }>("select property_id from rooms where id = $1", [reservation.room_id]);
  const propertyId = roomRows[0]?.property_id;
  const locks = (await listLocks()).filter(
    (lock) =>
      lock.property_id === propertyId && (lock.lock_kind === "front_door" || lock.room_id === reservation.room_id),
  );
  const provider = getLockProvider();
  const validFrom = `${reservation.check_in} 15:00:00`;
  const validTo = `${reservation.check_out} 11:00:00`;
  for (const lock of locks) {
    await provider.issuePin({ lockId: lock.id, pin, validFrom, validTo });
    await sql(
      `insert into access_credentials (reservation_id, lock_id, pin, valid_from, valid_to, status)
       values ($1,$2,$3,$4::timestamptz,$5::timestamptz,'active')`,
      [reservation.id, lock.id, pin, validFrom, validTo],
    );
    await audit(lock.id, reservation.id, "pin_issued", `PIN scoped to ${reservation.check_in} 15:00 through ${reservation.check_out} 11:00`);
  }
  await sql("update reservations set access_pin = $2 where id = $1", [reservation.id, pin]);
  return pin;
}

export async function regenerateAccess(reservationId: number) {
  const rows = await sql<Record<string, unknown>>(
    "select *, check_in::text as check_in, check_out::text as check_out from reservations where id = $1",
    [reservationId],
  );
  if (!rows[0]) throw new Error("Reservation not found");
  await sql("update access_credentials set status = 'revoked' where reservation_id = $1 and status = 'active'", [
    reservationId,
  ]);
  await sql("update reservations set access_pin = '' where id = $1", [reservationId]);
  const reservation = {
    id: reservationId,
    room_id: num(rows[0].room_id),
    check_in: String(rows[0].check_in).slice(0, 10),
    check_out: String(rows[0].check_out).slice(0, 10),
    status: String(rows[0].status),
    access_pin: "",
  } as Reservation;
  const pin = await issueAccessForReservation(reservation);
  await audit(null, reservationId, "pin_regenerated", "Host regenerated the stay PIN");
  return pin;
}

export async function revokeAccess(reservationId: number) {
  const creds = await listCredentials(reservationId);
  const provider = getLockProvider();
  for (const cred of creds.filter((item) => item.status === "active")) {
    await provider.revokePin(cred.lock_id, cred.pin);
    await audit(cred.lock_id, reservationId, "pin_revoked", "Access revoked");
  }
  await sql("update access_credentials set status = 'revoked' where reservation_id = $1", [reservationId]);
}

export async function setFaceEnrollment(reservationId: number, enrolled: boolean) {
  await sql("update reservations set face_enrolled = $2 where id = $1", [reservationId, enrolled]);
  await audit(null, reservationId, enrolled ? "face_enrolled" : "face_cleared", enrolled ? "Guest enrolled optional face check-in" : "Face check-in cleared; PIN remains");
  const rows = await sql<{ confirmation_code: string }>("select confirmation_code from reservations where id = $1", [reservationId]);
  if (rows[0]) {
    const { syncStayAutomation } = await import("./automations");
    await syncStayAutomation(rows[0].confirmation_code);
  }
}

export async function setLockFace(lockId: number, enabled: boolean) {
  await sql("update smart_locks set face_enabled = $2 where id = $1", [lockId, enabled]);
  await audit(lockId, null, "face_toggle", enabled ? "Face check-in enabled" : "Face check-in disabled; PIN fallback only");
}

export async function remoteUnlock(lockId: number) {
  const locks = await listLocks();
  const lock = locks.find((item) => item.id === lockId);
  if (!lock) throw new Error("Lock not found");
  await getLockProvider(lock.provider).remoteUnlock(lockId);
  await audit(lockId, null, "remote_unlock", "Simulated remote unlock");
  return { ok: true, lock: lock.name };
}

export async function accessForReservation(reservation: Reservation) {
  if (["confirmed", "checked_in", "pending"].includes(reservation.status) && !reservation.access_pin) {
    reservation.access_pin = await issueAccessForReservation(reservation);
  }
  const credentials = await listCredentials(reservation.id);
  return {
    pin: reservation.access_pin,
    face_enrolled: reservation.face_enrolled,
    valid_from: `${reservation.check_in} 15:00`,
    valid_to: `${reservation.check_out} 11:00`,
    credentials,
  };
}
