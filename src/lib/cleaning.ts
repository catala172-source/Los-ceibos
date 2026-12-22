import { sql } from "./db";
import { asStringArray, num } from "./money";
import type { Reservation } from "./types";

export type CleaningJob = {
  id: number;
  reservation_id: number;
  room_id: number;
  cleaner_name: string;
  cleaner_phone: string;
  next_check_in: string | null;
  status: string;
  photo_verified: boolean;
  checklist: string[];
  room_name?: string;
  room_number?: string;
  guest_name?: string;
  confirmation_code?: string;
};

export type DispatchEntry = {
  id: number;
  job_id: number | null;
  channel: string;
  recipient: string;
  message: string;
  status: string;
  created_at: string;
};

const CLEANER = { name: "Lucía Méndez", phone: "407-555-0190" };

export async function dispatchCheckoutCleaning(reservation: Reservation) {
  const existing = await sql<{ id: number }>("select id from cleaning_jobs where reservation_id = $1", [reservation.id]);
  if (existing.length) return existing[0].id;

  const next = await sql<{ check_in: string }>(
    `select check_in::text as check_in from reservations
     where room_id = $1 and status in ('confirmed','pending','checked_in') and check_in >= $2::date
     order by check_in limit 1`,
    [reservation.room_id, reservation.check_out],
  );
  const room = await sql<{ name: string; room_number: string }>(
    "select name, room_number from rooms where id = $1",
    [reservation.room_id],
  );
  const checklist = ["clean", "linens", "restock", "inspect", "photo"];
  const inserted = await sql<{ id: number }>(
    `insert into cleaning_jobs (reservation_id, room_id, cleaner_name, cleaner_phone, next_check_in, status, checklist)
     values ($1,$2,$3,$4,$5::date,'dispatched',$6::jsonb)
     returning id`,
    [
      reservation.id,
      reservation.room_id,
      CLEANER.name,
      CLEANER.phone,
      next[0]?.check_in?.slice(0, 10) ?? null,
      JSON.stringify(checklist),
    ],
  );
  const jobId = inserted[0].id;
  const roomLabel = room[0]?.room_number ? `Room ${room[0].room_number}` : room[0]?.name ?? "Room";
  const deadline = next[0]?.check_in ? ` Next check-in ${String(next[0].check_in).slice(0, 10)}.` : " No following arrival yet.";
  const message = `AI turnover: ${roomLabel} after ${reservation.confirmation_code}. Checklist: clean, linens, restock, inspect, photo.${deadline}`;
  for (const channel of ["sms", "whatsapp"]) {
    await sql(
      `insert into dispatch_log (job_id, channel, recipient, message, status)
       values ($1,$2,$3,$4,'simulated_sent')`,
      [jobId, channel, `${CLEANER.name} ${CLEANER.phone}`, message],
    );
  }
  await sql("update rooms set readiness = 'turnover' where id = $1", [reservation.room_id]);
  return jobId;
}

export async function listCleaningJobs(): Promise<CleaningJob[]> {
  const rows = await sql<Record<string, unknown>>(
    `select j.*, j.next_check_in::text as next_check_in, r.name as room_name, r.room_number,
            res.guest_name, res.confirmation_code
     from cleaning_jobs j
     join rooms r on r.id = j.room_id
     join reservations res on res.id = j.reservation_id
     order by j.id desc`,
  );
  return rows.map((row) => ({
    id: num(row.id),
    reservation_id: num(row.reservation_id),
    room_id: num(row.room_id),
    cleaner_name: String(row.cleaner_name),
    cleaner_phone: String(row.cleaner_phone),
    next_check_in: row.next_check_in ? String(row.next_check_in).slice(0, 10) : null,
    status: String(row.status),
    photo_verified: Boolean(row.photo_verified),
    checklist: asStringArray(row.checklist),
    room_name: String(row.room_name),
    room_number: String(row.room_number ?? ""),
    guest_name: String(row.guest_name ?? ""),
    confirmation_code: String(row.confirmation_code ?? ""),
  }));
}

export async function listDispatchLog(): Promise<DispatchEntry[]> {
  const rows = await sql<Record<string, unknown>>(
    "select *, created_at::text as created_at from dispatch_log order by id desc limit 40",
  );
  return rows.map((row) => ({
    id: num(row.id),
    job_id: row.job_id == null ? null : num(row.job_id),
    channel: String(row.channel),
    recipient: String(row.recipient),
    message: String(row.message),
    status: String(row.status),
    created_at: String(row.created_at),
  }));
}

export async function startCleaningJob(jobId: number) {
  const jobs = await sql<{ id: number; status: string }>("select id, status from cleaning_jobs where id = $1", [jobId]);
  if (!jobs[0]) throw new Error("Cleaning job not found");
  if (jobs[0].status === "verified") return;
  await sql("update cleaning_jobs set status = 'in_progress' where id = $1", [jobId]);
  await sql(
    `insert into dispatch_log (job_id, channel, recipient, message, status)
     values ($1,'system','Cleaning team','Turnover marked In Progress.','recorded')`,
    [jobId],
  );
}

export async function verifyCleaningJob(jobId: number) {
  const jobs = await sql<{ room_id: number }>("select room_id from cleaning_jobs where id = $1", [jobId]);
  if (!jobs[0]) throw new Error("Cleaning job not found");
  await sql(
    "update cleaning_jobs set status = 'verified', photo_verified = true where id = $1",
    [jobId],
  );
  await sql("update rooms set readiness = 'ready' where id = $1", [jobs[0].room_id]);
  await sql(
    `insert into dispatch_log (job_id, channel, recipient, message, status)
     values ($1,'system','Host desk','Turnover photo-verified. Room marked Ready.','recorded')`,
    [jobId],
  );
  const codes = await sql<{ confirmation_code: string }>(
    `select res.confirmation_code from cleaning_jobs j join reservations res on res.id = j.reservation_id where j.id = $1`,
    [jobId],
  );
  if (codes[0]) {
    const { syncStayAutomation } = await import("./automations");
    await syncStayAutomation(codes[0].confirmation_code);
  }
}
