import { sql } from "./db";
import { addDays, todayISO } from "./dates";
import { num } from "./money";

export const STAGE_KEYS = [
  "booking_confirmed",
  "access_issued",
  "checkout_cleaning",
  "post_stay_marketing",
] as const;

export type StageKey = (typeof STAGE_KEYS)[number];

export type AutomationStage = {
  stage_key: string;
  status: string;
  detail: string;
};

export type AutomationRun = {
  id: number;
  kind: string;
  reference_code: string;
  guest_email: string;
  guest_name: string;
  guest_origin: string;
  preferred_language: string;
  status: string;
  current_stage: string;
  stages: AutomationStage[];
  events: { stage_key: string; event_type: string; message: string; created_at: string }[];
  deliveries: MarketingDelivery[];
};

export type MarketingDelivery = {
  id: number;
  run_id: number;
  subject: string;
  body: string;
  channel: string;
  language: string;
  status: string;
  scheduled_for: string | null;
  segment: string;
};

export type Campaign = {
  id: number;
  slug: string;
  name: string;
  segment: string;
  trigger_kind: string;
  delay_days: number;
  channel: string;
  subject_en: string;
  subject_es: string;
  body_en: string;
  body_es: string;
  active: boolean;
};

const STAGE_LABEL: Record<string, string> = {
  booking_confirmed: "Booking confirmed",
  access_issued: "Smart-lock access issued",
  checkout_cleaning: "Checkout and cleaning dispatch",
  post_stay_marketing: "Post-stay marketing loop",
};

function mapCampaign(row: Record<string, unknown>): Campaign {
  return {
    id: num(row.id),
    slug: String(row.slug),
    name: String(row.name),
    segment: String(row.segment),
    trigger_kind: String(row.trigger_kind),
    delay_days: num(row.delay_days),
    channel: String(row.channel),
    subject_en: String(row.subject_en),
    subject_es: String(row.subject_es),
    body_en: String(row.body_en),
    body_es: String(row.body_es),
    active: Boolean(row.active),
  };
}

async function event(runId: number, stageKey: string, eventType: string, message: string, payload: Record<string, unknown> = {}) {
  await sql(
    `insert into automation_events (run_id, stage_key, event_type, message, payload)
     values ($1,$2,$3,$4,$5::jsonb)`,
    [runId, stageKey, eventType, message, JSON.stringify(payload)],
  );
}

async function setStage(runId: number, stageKey: string, status: string, detail: string) {
  await sql(
    `update automation_stages
     set status = $3,
         detail = $4,
         started_at = coalesce(started_at, now()),
         completed_at = case when $3 in ('done', 'continuous') then now() else completed_at end
     where run_id = $1 and stage_key = $2`,
    [runId, stageKey, status, detail],
  );
  await sql(
    `update automation_runs set current_stage = $2, updated_at = now() where id = $1`,
    [runId, stageKey],
  );
}

async function ensureRun(input: {
  kind: string;
  referenceCode: string;
  guestEmail: string;
  guestName: string;
  guestOrigin: string;
  preferredLanguage: string;
}) {
  const existing = await sql<{ id: number }>("select id from automation_runs where reference_code = $1", [input.referenceCode]);
  if (existing[0]) {
    await sql(
      `update automation_runs
       set guest_email=$2, guest_name=$3, guest_origin=$4, preferred_language=$5, updated_at=now()
       where id=$1`,
      [
        existing[0].id,
        input.guestEmail.toLowerCase(),
        input.guestName,
        input.guestOrigin,
        input.preferredLanguage === "es" ? "es" : "en",
      ],
    );
    return existing[0].id;
  }
  const inserted = await sql<{ id: number }>(
    `insert into automation_runs (kind, reference_code, guest_email, guest_name, guest_origin, preferred_language, status, current_stage)
     values ($1,$2,$3,$4,$5,$6,'active','booking_confirmed')
     returning id`,
    [
      input.kind,
      input.referenceCode,
      input.guestEmail.toLowerCase(),
      input.guestName,
      input.guestOrigin,
      input.preferredLanguage === "es" ? "es" : "en",
    ],
  );
  const runId = inserted[0].id;
  for (const stage of STAGE_KEYS) {
    await sql(
      `insert into automation_stages (run_id, stage_key, status, detail)
       values ($1,$2,'pending','')`,
      [runId, stage],
    );
  }
  return runId;
}

function interestList(value: unknown) {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function directionLabel(origin: string, kind: string) {
  if (kind === "tour" || origin === "us") return "US → Bolivia";
  if (origin === "bolivia") return "Bolivia → Orlando";
  return "International exchange";
}

export async function startStayAutomation(input: {
  confirmationCode: string;
  guestEmail: string;
  guestName: string;
  guestOrigin: string;
  preferredLanguage?: string;
  pin?: string;
  faceEnrolled?: boolean;
  interests?: string[];
}) {
  const runId = await ensureRun({
    kind: "stay",
    referenceCode: input.confirmationCode,
    guestEmail: input.guestEmail,
    guestName: input.guestName,
    guestOrigin: input.guestOrigin,
    preferredLanguage: input.preferredLanguage || "en",
  });
  const interests = (input.interests ?? []).join(", ") || "no interests recorded";
  await setStage(
    runId,
    "booking_confirmed",
    "done",
    `CRM profile saved for ${input.guestName}. ${directionLabel(input.guestOrigin, "stay")}. Preferences: ${interests}.`,
  );
  await event(runId, "booking_confirmed", "crm_upsert", `Guest CRM updated for ${input.guestEmail || input.guestName}`);

  const language = input.preferredLanguage === "es" ? "es" : "en";
  const pin = input.pin || "";
  const face = input.faceEnrolled ? "Face check-in enrolled; PIN remains the fallback." : "Face check-in not enrolled; PIN fallback is active.";
  const arrival =
    language === "es"
      ? `Llegada Los Ceibos: su PIN ${pin || "pendiente"} abre la puerta desde las 15:00 hasta las 11:00 de salida.`
      : `Los Ceibos arrival: PIN ${pin || "pending"} opens the door from 3:00 pm until 11:00 am on departure.`;
  await setStage(runId, "access_issued", pin ? "done" : "active", `${pin ? `PIN ${pin} issued.` : "PIN pending."} ${face} Arrival message queued in ${language.toUpperCase()}.`);
  await event(runId, "access_issued", "arrival_queued", arrival, { pin, language, face_enrolled: Boolean(input.faceEnrolled) });
  return getAutomationRun(input.confirmationCode);
}

export async function startTourAutomation(input: {
  confirmationCode: string;
  guestEmail: string;
  guestName: string;
  guestOrigin: string;
  preferredLanguage?: string;
  interests?: string[];
}) {
  const runId = await ensureRun({
    kind: "tour",
    referenceCode: input.confirmationCode,
    guestEmail: input.guestEmail,
    guestName: input.guestName,
    guestOrigin: input.guestOrigin || "us",
    preferredLanguage: input.preferredLanguage || "en",
  });
  await setStage(
    runId,
    "booking_confirmed",
    "done",
    `CRM profile saved for ${input.guestName}. US → Bolivia. Preferences: ${(input.interests ?? []).join(", ") || "no interests recorded"}.`,
  );
  await event(runId, "booking_confirmed", "crm_upsert", `Guest CRM updated for ${input.guestEmail || input.guestName}`);
  const language = input.preferredLanguage === "es" ? "es" : "en";
  const arrival =
    language === "es"
      ? "Llegada a Los Ceibos Tarija: el hotel socio confirma el check-in. Los vuelos no están incluidos."
      : "Los Ceibos Tarija arrival: the partner hotel confirms check-in. Flights are not included.";
  await setStage(runId, "access_issued", "done", `Partner-hotel arrival message queued in ${language.toUpperCase()}. No Orlando door PIN is issued for the Tarija tour.`);
  await event(runId, "access_issued", "arrival_queued", arrival, { language });
  return getAutomationRun(input.confirmationCode);
}

async function cleaningDetail(reservationId: number) {
  const jobs = await sql<{ status: string; photo_verified: boolean }>(
    "select status, photo_verified from cleaning_jobs where reservation_id = $1 order by id desc limit 1",
    [reservationId],
  );
  if (!jobs[0]) return { status: "pending", detail: "Waiting for checkout." };
  if (jobs[0].photo_verified || jobs[0].status === "verified") {
    return { status: "done", detail: "Photo-Verified Ready. Turnover checklist closed." };
  }
  if (jobs[0].status === "in_progress") {
    return { status: "active", detail: "In Progress. Cleaning team is on the turnover checklist." };
  }
  return { status: "active", detail: "Dispatched. Cleaning team notified by simulated SMS and WhatsApp." };
}

async function queueCampaigns(
  run: { id: number; guest_email: string; guest_origin: string; preferred_language: string; kind: string },
  anchorDate: string,
) {
  const existing = await sql("select id from marketing_deliveries where run_id = $1", [run.id]);
  if (existing.length) return;
  const campaigns = await listCampaigns();
  const segment = run.kind === "tour" ? "us" : run.guest_origin;
  const language = run.preferred_language === "es" ? "es" : "en";
  const start = anchorDate || todayISO();
  for (const campaign of campaigns.filter((item) => item.active && (item.segment === "all" || item.segment === segment))) {
    await sql(
      `insert into marketing_deliveries (
        run_id, campaign_id, guest_email, segment, channel, language, subject, body, status, scheduled_for
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,'queued',$9::date)`,
      [
        run.id,
        campaign.id,
        run.guest_email,
        segment,
        campaign.channel,
        language,
        language === "es" ? campaign.subject_es : campaign.subject_en,
        language === "es" ? campaign.body_es : campaign.body_en,
        addDays(start, campaign.delay_days),
      ],
    );
  }
  const queued = await sql<{ count: string }>("select count(*)::text as count from marketing_deliveries where run_id = $1", [run.id]);
  await setStage(run.id, "post_stay_marketing", "continuous", `Continuous loop armed. ${queued[0]?.count ?? 0} post-stay messages queued.`);
  await event(run.id, "post_stay_marketing", "enrolled", "Past guest enrolled in the ongoing marketing sequence.");
  await sql("update automation_runs set status = 'continuous', current_stage = 'post_stay_marketing', updated_at = now() where id = $1", [run.id]);
}

export async function syncStayAutomation(code: string) {
  const rows = await sql<Record<string, unknown>>(
    `select id, confirmation_code, guest_email, guest_name, guest_origin, preferred_language, interests, access_pin, face_enrolled, status, check_out::text as check_out
     from reservations where upper(confirmation_code) = upper($1)`,
    [code],
  );
  if (!rows[0]) return null;
  const reservation = rows[0];
  await startStayAutomation({
    confirmationCode: String(reservation.confirmation_code),
    guestEmail: String(reservation.guest_email ?? ""),
    guestName: String(reservation.guest_name ?? ""),
    guestOrigin: String(reservation.guest_origin ?? "international"),
    preferredLanguage: String(reservation.preferred_language ?? "en"),
    pin: String(reservation.access_pin ?? ""),
    faceEnrolled: Boolean(reservation.face_enrolled),
    interests: interestList(reservation.interests),
  });
  const run = await sql<Record<string, unknown>>("select * from automation_runs where reference_code = $1", [String(reservation.confirmation_code)]);
  if (!run[0]) return null;
  const runId = num(run[0].id);
  const status = String(reservation.status);
  if (status === "checked_out" || status === "completed") {
    const cleaning = await cleaningDetail(num(reservation.id));
    await setStage(runId, "checkout_cleaning", cleaning.status, cleaning.detail);
    await event(runId, "checkout_cleaning", "cleaning_sync", cleaning.detail);
    await queueCampaigns({
      id: runId,
      guest_email: String(run[0].guest_email),
      guest_origin: String(run[0].guest_origin),
      preferred_language: String(run[0].preferred_language),
      kind: "stay",
    }, String(reservation.check_out).slice(0, 10));
  }
  return getAutomationRun(String(reservation.confirmation_code));
}

export async function syncTourAutomation(code: string) {
  const rows = await sql<Record<string, unknown>>(
    `select confirmation_code, guest_email, guest_name, guest_origin, preferred_language, interests, status, start_date::text as start_date
     from tour_reservations where upper(confirmation_code) = upper($1)`,
    [code],
  );
  if (!rows[0]) return null;
  await startTourAutomation({
    confirmationCode: String(rows[0].confirmation_code),
    guestEmail: String(rows[0].guest_email ?? ""),
    guestName: String(rows[0].guest_name ?? ""),
    guestOrigin: String(rows[0].guest_origin ?? "us"),
    preferredLanguage: String(rows[0].preferred_language ?? "en"),
    interests: interestList(rows[0].interests),
  });
  if (String(rows[0].status) === "completed") {
    const run = await sql<Record<string, unknown>>("select * from automation_runs where reference_code = $1", [String(rows[0].confirmation_code)]);
    if (run[0]) {
      await setStage(num(run[0].id), "checkout_cleaning", "done", "Photo-Verified Ready. Tarija partner turnover closed.");
      await queueCampaigns({
        id: num(run[0].id),
        guest_email: String(run[0].guest_email),
        guest_origin: String(run[0].guest_origin),
        preferred_language: String(run[0].preferred_language),
        kind: "tour",
      }, addDays(String(rows[0].start_date).slice(0, 10), 5));
    }
  }
  return getAutomationRun(String(rows[0].confirmation_code));
}

export async function getAutomationRun(code: string): Promise<AutomationRun | null> {
  const runs = await sql<Record<string, unknown>>("select * from automation_runs where upper(reference_code) = upper($1)", [code.trim()]);
  if (!runs[0]) return null;
  return hydrateRun(runs[0]);
}

async function hydrateRun(row: Record<string, unknown>): Promise<AutomationRun> {
  const id = num(row.id);
  const stages = await sql<Record<string, unknown>>(
    "select stage_key, status, detail from automation_stages where run_id = $1 order by id",
    [id],
  );
  const events = await sql<Record<string, unknown>>(
    "select stage_key, event_type, message, created_at::text as created_at from automation_events where run_id = $1 order by id",
    [id],
  );
  const deliveries = await listDeliveries(id);
  return {
    id,
    kind: String(row.kind),
    reference_code: String(row.reference_code),
    guest_email: String(row.guest_email),
    guest_name: String(row.guest_name),
    guest_origin: String(row.guest_origin),
    preferred_language: String(row.preferred_language),
    status: String(row.status),
    current_stage: String(row.current_stage),
    stages: stages.map((stage) => ({
      stage_key: String(stage.stage_key),
      status: String(stage.status),
      detail: String(stage.detail ?? ""),
    })),
    events: events.map((item) => ({
      stage_key: String(item.stage_key),
      event_type: String(item.event_type),
      message: String(item.message),
      created_at: String(item.created_at),
    })),
    deliveries,
  };
}

export async function listAutomationRuns(email?: string) {
  await backfillRuns();
  const rows = email
    ? await sql<Record<string, unknown>>("select * from automation_runs where lower(guest_email) = lower($1) order by id desc", [email])
    : await sql<Record<string, unknown>>("select * from automation_runs order by id desc");
  const runs: AutomationRun[] = [];
  for (const row of rows) runs.push(await hydrateRun(row));
  return runs;
}

async function backfillRuns() {
  const stays = await sql<{ confirmation_code: string }>("select confirmation_code from reservations order by id");
  for (const stay of stays) {
    const existing = await sql("select id from automation_runs where reference_code = $1", [stay.confirmation_code]);
    if (!existing.length) await syncStayAutomation(stay.confirmation_code);
  }
  const tours = await sql<{ confirmation_code: string }>("select confirmation_code from tour_reservations order by id");
  for (const tour of tours) {
    const existing = await sql("select id from automation_runs where reference_code = $1", [tour.confirmation_code]);
    if (!existing.length) await syncTourAutomation(tour.confirmation_code);
  }
}

export async function listCampaigns() {
  const rows = await sql<Record<string, unknown>>("select * from automation_campaigns order by delay_days, id");
  return rows.map(mapCampaign);
}

export async function updateCampaign(id: number, patch: Partial<Campaign>) {
  const current = (await listCampaigns()).find((item) => item.id === id);
  if (!current) throw new Error("Campaign not found");
  const clean = Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined));
  const next = { ...current, ...clean };
  await sql(
    `update automation_campaigns set
      name=$2, segment=$3, trigger_kind=$4, delay_days=$5, channel=$6,
      subject_en=$7, subject_es=$8, body_en=$9, body_es=$10, active=$11, updated_at=now()
     where id=$1`,
    [
      id,
      next.name,
      next.segment,
      next.trigger_kind,
      next.delay_days,
      next.channel,
      next.subject_en,
      next.subject_es,
      next.body_en,
      next.body_es,
      next.active,
    ],
  );
  return (await listCampaigns()).find((item) => item.id === id);
}

async function listDeliveries(runId: number): Promise<MarketingDelivery[]> {
  const rows = await sql<Record<string, unknown>>(
    `select id, run_id, subject, body, channel, language, status, scheduled_for::text as scheduled_for, segment
     from marketing_deliveries where run_id = $1 order by scheduled_for, id`,
    [runId],
  );
  return rows.map((row) => ({
    id: num(row.id),
    run_id: num(row.run_id),
    subject: String(row.subject),
    body: String(row.body),
    channel: String(row.channel),
    language: String(row.language),
    status: String(row.status),
    scheduled_for: row.scheduled_for ? String(row.scheduled_for).slice(0, 10) : null,
    segment: String(row.segment),
  }));
}

async function deliverNext(run: AutomationRun) {
  const next = run.deliveries.find((item) => item.status === "queued");
  if (!next) {
    const campaigns = await listCampaigns();
    const loop = campaigns.find((item) => item.active && item.trigger_kind === "seasonal") ?? campaigns.find((item) => item.active);
    if (!loop) throw new Error("No active campaign remains for the continuous loop");
    const language = run.preferred_language === "es" ? "es" : "en";
    await sql(
      `insert into marketing_deliveries (
        run_id, campaign_id, guest_email, segment, channel, language, subject, body, status, scheduled_for
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,'queued',$9::date)`,
      [
        run.id,
        loop.id,
        run.guest_email,
        run.guest_origin,
        loop.channel,
        language,
        language === "es" ? loop.subject_es : loop.subject_en,
        language === "es" ? loop.body_es : loop.body_en,
        todayISO(),
      ],
    );
    await event(run.id, "post_stay_marketing", "loop_queued", "Continuous loop queued the next seasonal message.");
    const refreshed = await getAutomationRun(run.reference_code);
    if (!refreshed) throw new Error("Automation run missing");
    return deliverNext(refreshed);
  }
  await sql(
    "update marketing_deliveries set status = 'delivered_simulated', delivered_at = now() where id = $1",
    [next.id],
  );
  await setStage(run.id, "post_stay_marketing", "continuous", `Delivered: ${next.subject}. Loop remains active.`);
  await event(run.id, "post_stay_marketing", "delivered", `${next.channel} · ${next.subject}`, { delivery_id: next.id });
  await sql("update automation_runs set status = 'continuous', updated_at = now() where id = $1", [run.id]);
}

export async function advanceAutomation(code: string) {
  let run = (await getAutomationRun(code)) ?? (await syncStayAutomation(code)) ?? (await syncTourAutomation(code));
  if (!run) throw new Error("No automation run for that booking");

  if (run.kind === "stay") {
    const stays = await sql<{ id: number; status: string }>(
      "select id, status from reservations where upper(confirmation_code) = upper($1)",
      [code],
    );
    const stay = stays[0];
    if (!stay) throw new Error("Stay not found");
    const cleaning = run.stages.find((stage) => stage.stage_key === "checkout_cleaning");
    if (stay.status === "confirmed" || stay.status === "checked_in" || stay.status === "pending") {
      const { guestCheckout } = await import("./store");
      if (stay.status === "pending") {
        const { updateReservation } = await import("./store");
        await updateReservation(stay.id, { status: "confirmed" });
      }
      await guestCheckout(code);
      return getAutomationRun(code);
    }
    const jobs = await sql<{ id: number; status: string; photo_verified: boolean }>(
      "select id, status, photo_verified from cleaning_jobs where reservation_id = $1 order by id desc limit 1",
      [stay.id],
    );
    if (jobs[0] && !jobs[0].photo_verified && jobs[0].status === "dispatched") {
      const { startCleaningJob } = await import("./cleaning");
      await startCleaningJob(jobs[0].id);
      await syncStayAutomation(code);
      return getAutomationRun(code);
    }
    if (jobs[0] && !jobs[0].photo_verified) {
      const { verifyCleaningJob } = await import("./cleaning");
      await verifyCleaningJob(jobs[0].id);
      await syncStayAutomation(code);
      return getAutomationRun(code);
    }
    if (cleaning?.status !== "done") {
      await syncStayAutomation(code);
      return getAutomationRun(code);
    }
  } else {
    const cleaning = run.stages.find((stage) => stage.stage_key === "checkout_cleaning");
    if (!cleaning || cleaning.status === "pending") {
      await setStage(run.id, "checkout_cleaning", "active", "Dispatched. Tarija partner team notified for tour turnover.");
      await event(run.id, "checkout_cleaning", "cleaning_dispatched", "Simulated Tarija turnover notice sent.");
      return getAutomationRun(code);
    }
    if (cleaning.status === "active" && cleaning.detail.startsWith("Dispatched")) {
      await setStage(run.id, "checkout_cleaning", "active", "In Progress. Partner team is on the tour turnover checklist.");
      return getAutomationRun(code);
    }
    if (cleaning.status !== "done") {
      await sql("update tour_reservations set status = 'completed' where upper(confirmation_code) = upper($1)", [code]);
      await syncTourAutomation(code);
      return getAutomationRun(code);
    }
  }

  run = (await getAutomationRun(code))!;
  await deliverNext(run);
  return getAutomationRun(code);
}

export function stageLabel(key: string) {
  return STAGE_LABEL[key] ?? key.replaceAll("_", " ");
}
