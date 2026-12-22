import { sql } from "./db";
import { num } from "./money";
import { listCleaningJobs } from "./cleaning";
import { listCredentials, listLocks } from "./access";
import { listTourReservations } from "./tours";

export async function recordOrlandoReferral(code: string, guestName: string, total: number, origin: string) {
  if (origin !== "bolivia") return;
  const existing = await sql("select id from partner_ledger where reference_code = $1", [code]);
  if (existing.length) return;
  const commission = Math.round(total * 0.08 * 100) / 100;
  await sql(
    `insert into partner_ledger (direction, reference_code, guest_name, gross_amount, commission_rate, commission_amount, partner_name, status)
     values ('bolivia_to_orlando',$1,$2,$3,8,$4,'Los Ceibos Tarija','accrued')`,
    [code, guestName, total, commission],
  );
}

export async function partnerDashboard() {
  const ledger = await sql<Record<string, unknown>>("select * from partner_ledger order by id desc");
  const orlando = await sql<Record<string, unknown>>(
    `select confirmation_code, guest_name, guest_origin, status, total, check_in::text as check_in
     from reservations where guest_origin = 'bolivia' order by id desc`,
  );
  const tours = await listTourReservations();
  const locks = await listLocks();
  const credentials = await listCredentials();
  const jobs = await listCleaningJobs();
  const { listOverflowReferrals } = await import("./overflow");
  const overflow = await listOverflowReferrals();
  const rows = ledger.map((row) => ({
    id: num(row.id),
    direction: String(row.direction),
    reference_code: String(row.reference_code),
    guest_name: String(row.guest_name),
    gross_amount: num(row.gross_amount),
    commission_rate: num(row.commission_rate),
    commission_amount: num(row.commission_amount),
    partner_name: String(row.partner_name),
    status: String(row.status),
  }));
  return {
    ledger: rows,
    boliviaGuests: orlando.map((row) => ({
      confirmation_code: String(row.confirmation_code),
      guest_name: String(row.guest_name),
      status: String(row.status),
      total: num(row.total),
      check_in: String(row.check_in).slice(0, 10),
    })),
    tours,
    locksOnline: locks.filter((lock) => lock.online).length,
    activePins: credentials.filter((item) => item.status === "active").length,
    openCleaning: jobs.filter((job) => job.status !== "verified").length,
    commissionTotal: rows.reduce((sum, row) => sum + row.commission_amount, 0),
    overflow,
  };
}

export async function escalateToHost(input: { name: string; email: string; locale: string; message: string }) {
  if (!input.message.trim()) throw new Error("Message is required");
  await sql(
    `insert into concierge_escalations (guest_name, guest_email, locale, message)
     values ($1,$2,$3,$4)`,
    [input.name, input.email, input.locale, input.message],
  );
}

export async function listEscalations() {
  return sql<Record<string, unknown>>(
    "select *, created_at::text as created_at from concierge_escalations order by id desc limit 30",
  );
}
