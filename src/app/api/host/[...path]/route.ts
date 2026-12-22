import { addDays, isISODate, todayISO } from "@/lib/dates";
import { requireHost } from "@/lib/hostAuth";
import { cleanMultiline, cleanText, fail, privateJson as json } from "@/lib/http";
import {
  addSeasonalRate,
  addUpgradeTask,
  analytics,
  calendarPayload,
  createBlock,
  createProperty,
  createReservation,
  createRoom,
  deleteBlock,
  deleteSeasonalRate,
  getPropertyById,
  getRoom,
  hostOverview,
  listHousekeeping,
  listProperties,
  listReservations,
  listRooms,
  listSeasonal,
  listUpgradeTasks,
  updateGrowthSettings,
  updateHousekeeping,
  updateProperty,
  updateReservation,
  updateRoom,
  updateRoomInstructions,
  updateUpgradeTask,
} from "@/lib/store";
import { listAudit, listCredentials, listLocks, regenerateAccess, remoteUnlock, setLockFace } from "@/lib/access";
import { listCleaningJobs, listDispatchLog, verifyCleaningJob } from "@/lib/cleaning";
import { listEscalations, partnerDashboard } from "@/lib/partner";
import { listTourReservations, updateTourStatus } from "@/lib/tours";
import { listGuestProfiles, updateVipNotes } from "@/lib/crm";
import { listHostApplications, reviewHostApplication } from "@/lib/hosts";
import type { Property, ReservationStatus, Room, TaskStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  try {
    const identity = await requireHost(request);
    if (identity instanceof Response) return identity;
    const { path } = await context.params;
    const url = new URL(request.url);

    if (path[0] === "overview") return json(await hostOverview());
    if (path[0] === "properties" && !path[1]) {
      return json({ properties: await listProperties(), rooms: await listRooms() });
    }
    if (path[0] === "properties" && path[1]) {
      const property = await getPropertyById(Number(path[1]));
      if (!property) return json({ error: "Property not found" }, 404);
      return json({ property, rooms: await listRooms({ propertyId: property.id }) });
    }
    if (path[0] === "rooms" && path[1]) {
      const room = await getRoom(Number(path[1]));
      if (!room) return json({ error: "Room not found" }, 404);
      return json({
        room,
        seasonal: await listSeasonal(room.id),
        tasks: await listUpgradeTasks(room.id),
      });
    }
    if (path[0] === "calendar") {
      const start = url.searchParams.get("start") || todayISO();
      const days = Math.min(42, Math.max(7, Number(url.searchParams.get("days") || 21)));
      if (!isISODate(start)) return json({ error: "Invalid start date" }, 400);
      return json(await calendarPayload(start, addDays(start, days)));
    }
    if (path[0] === "reservations") {
      return json({ reservations: await listReservations(url.searchParams.get("status") || "all") });
    }
    if (path[0] === "housekeeping") return json({ tasks: await listHousekeeping() });
    if (path[0] === "analytics") return json(await analytics());
    if (path[0] === "access") {
      return json({ locks: await listLocks(), credentials: await listCredentials(), audit: await listAudit() });
    }
    if (path[0] === "cleaning") {
      return json({ jobs: await listCleaningJobs(), log: await listDispatchLog() });
    }
    if (path[0] === "partners") return json(await partnerDashboard());
    if (path[0] === "tours") return json({ reservations: await listTourReservations() });
    if (path[0] === "escalations") return json({ escalations: await listEscalations() });
    if (path[0] === "crm") {
      return json({
        guests: await listGuestProfiles({
          q: url.searchParams.get("q") || undefined,
          interest: url.searchParams.get("interest") || undefined,
          origin: url.searchParams.get("origin") || undefined,
        }),
      });
    }
    if (path[0] === "hosts") return json({ applications: await listHostApplications() });
    if (path[0] === "automations") {
      const { listAutomationRuns, listCampaigns } = await import("@/lib/automations");
      return json({
        runs: await listAutomationRuns(url.searchParams.get("email") || undefined),
        campaigns: await listCampaigns(),
      });
    }
    if (path[0] === "pricing") {
      const rooms = await listRooms();
      const seasonal = [];
      for (const room of rooms) seasonal.push(...(await listSeasonal(room.id)));
      return json({ rooms, seasonal });
    }
    return json({ error: "Not found" }, 404);
  } catch (error) {
    return fail(error, 500);
  }
}

export async function POST(request: Request, context: { params: Promise<{ path: string[] }> }) {
  try {
    const identity = await requireHost(request);
    if (identity instanceof Response) return identity;
    const { path } = await context.params;
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

    if (path[0] === "properties") {
      const name = cleanText(body.name, 120);
      if (!name) return json({ error: "Property name is required" }, 400);
      const property = await createProperty({
        name,
        property_type: cleanText(body.property_type, 40) || "house",
        tagline: cleanText(body.tagline, 180),
        description: cleanMultiline(body.description, 2000),
        address: cleanText(body.address, 160),
        city: cleanText(body.city, 80),
        region: cleanText(body.region, 80),
        country: cleanText(body.country, 80) || "United States",
        photos: Array.isArray(body.photos) ? body.photos.map(String).slice(0, 8) : undefined,
        amenities: Array.isArray(body.amenities) ? body.amenities.map(String).slice(0, 24) : [],
        house_rules: Array.isArray(body.house_rules) ? body.house_rules.map(String).slice(0, 16) : [],
      });
      return json({ property }, 201);
    }

    if (path[0] === "rooms") {
      const name = cleanText(body.name, 80);
      const propertyId = Number(body.property_id);
      if (!name || !propertyId) return json({ error: "Room name and property are required" }, 400);
      const room = await createRoom({
        property_id: propertyId,
        name,
        room_type: cleanText(body.room_type, 40) || "private_room",
        status: (cleanText(body.status, 20) as Room["status"]) || "owner",
        description: cleanMultiline(body.description, 2000),
        bed_setup: cleanText(body.bed_setup, 80) || "Queen bed",
        max_guests: Number(body.max_guests || 2),
        base_rate: Number(body.base_rate || 140),
        weekend_rate: Number(body.weekend_rate || 170),
      });
      return json({ room }, 201);
    }

    if (path[0] === "blocks") {
      const block = await createBlock(
        Number(body.roomId),
        String(body.start ?? ""),
        String(body.end ?? ""),
        cleanText(body.reason, 120) || "Blocked",
      );
      return json({ block }, 201);
    }

    if (path[0] === "reservations") {
      const reservation = await createReservation({
        roomId: Number(body.roomId),
        guestName: cleanText(body.guestName, 80) || "Manual guest",
        guestEmail: cleanText(body.guestEmail, 120),
        guestPhone: cleanText(body.guestPhone, 40),
        guests: Number(body.guests || 1),
        checkIn: String(body.checkIn ?? ""),
        checkOut: String(body.checkOut ?? ""),
        specialRequests: cleanMultiline(body.specialRequests, 500),
        source: "manual",
        status: "confirmed",
      });
      return json({ reservation }, 201);
    }

    if (path[0] === "seasonal") {
      await addSeasonalRate({
        room_id: Number(body.room_id),
        name: cleanText(body.name, 80) || "Seasonal rate",
        start_date: String(body.start_date ?? ""),
        end_date: String(body.end_date ?? ""),
        nightly_rate: Number(body.nightly_rate),
        weekend_rate: Number(body.weekend_rate),
      });
      return json({ ok: true }, 201);
    }

    if (path[0] === "upgrade-tasks") {
      await addUpgradeTask(Number(body.room_id), cleanText(body.title, 160), Number(body.cost || 0));
      return json({ ok: true }, 201);
    }

    if (path[0] === "access" && path[1] === "unlock") {
      return json(await remoteUnlock(Number(body.lockId)));
    }
    if (path[0] === "access" && path[1] === "regenerate") {
      const pin = await regenerateAccess(Number(body.reservationId));
      return json({ pin });
    }
    if (path[0] === "automations" && path[1] === "advance") {
      const { advanceAutomation } = await import("@/lib/automations");
      const run = await advanceAutomation(cleanText(body.code, 48));
      return json({ run });
    }

    return json({ error: "Not found" }, 404);
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ path: string[] }> }) {
  try {
    const identity = await requireHost(request);
    if (identity instanceof Response) return identity;
    const { path } = await context.params;
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

    if (path[0] === "properties" && path[1]) {
      const property = await updateProperty(Number(path[1]), {
        name: body.name != null ? cleanText(body.name, 120) : undefined,
        property_type: body.property_type != null ? cleanText(body.property_type, 40) : undefined,
        tagline: body.tagline != null ? cleanText(body.tagline, 180) : undefined,
        description: body.description != null ? cleanMultiline(body.description, 2000) : undefined,
        address: body.address != null ? cleanText(body.address, 160) : undefined,
        city: body.city != null ? cleanText(body.city, 80) : undefined,
        region: body.region != null ? cleanText(body.region, 80) : undefined,
        country: body.country != null ? cleanText(body.country, 80) : undefined,
        photos: Array.isArray(body.photos) ? body.photos.map(String).slice(0, 8) : undefined,
        amenities: Array.isArray(body.amenities) ? body.amenities.map(String).slice(0, 24) : undefined,
        house_rules: Array.isArray(body.house_rules) ? body.house_rules.map(String).slice(0, 16) : undefined,
      });
      return json({ property });
    }
    if (path[0] === "rooms" && path[1]) {
      const room = await updateRoom(Number(path[1]), {
        name: body.name != null ? cleanText(body.name, 80) : undefined,
        room_type: body.room_type != null ? cleanText(body.room_type, 40) : undefined,
        status: body.status != null ? (cleanText(body.status, 20) as Room["status"]) : undefined,
        description: body.description != null ? cleanMultiline(body.description, 2000) : undefined,
        bed_setup: body.bed_setup != null ? cleanText(body.bed_setup, 80) : undefined,
        bedrooms: body.bedrooms != null ? Number(body.bedrooms) : undefined,
        bathrooms: body.bathrooms != null ? Number(body.bathrooms) : undefined,
        max_guests: body.max_guests != null ? Number(body.max_guests) : undefined,
        photos: Array.isArray(body.photos) ? body.photos.map(String).slice(0, 8) : undefined,
        amenities: Array.isArray(body.amenities) ? body.amenities.map(String).slice(0, 24) : undefined,
        base_rate: body.base_rate != null ? Number(body.base_rate) : undefined,
        weekend_rate: body.weekend_rate != null ? Number(body.weekend_rate) : undefined,
        cleaning_fee: body.cleaning_fee != null ? Number(body.cleaning_fee) : undefined,
        min_nights: body.min_nights != null ? Number(body.min_nights) : undefined,
        check_in_instructions: body.check_in_instructions != null ? cleanMultiline(body.check_in_instructions, 1000) : undefined,
      });
      return json({ room });
    }
    if (path[0] === "reservations" && path[1]) {
      const reservation = await updateReservation(Number(path[1]), {
        status: body.status ? (String(body.status) as ReservationStatus) : undefined,
        host_notes: body.host_notes != null ? cleanMultiline(body.host_notes, 1000) : undefined,
      });
      if (body.check_in_instructions != null) {
        await updateRoomInstructions(reservation.room_id, cleanMultiline(body.check_in_instructions, 1000));
      }
      return json({ reservation: await listReservations().then((rows) => rows.find((row) => row.id === reservation.id)) });
    }
    if (path[0] === "housekeeping" && path[1]) {
      await updateHousekeeping(Number(path[1]), {
        status: body.status ? (String(body.status) as TaskStatus) : undefined,
        notes: body.notes != null ? cleanMultiline(body.notes, 400) : undefined,
      });
      return json({ ok: true });
    }
    if (path[0] === "upgrade-tasks" && path[1]) {
      await updateUpgradeTask(Number(path[1]), {
        done: typeof body.done === "boolean" ? body.done : undefined,
        title: body.title != null ? cleanText(body.title, 160) : undefined,
        cost: body.cost != null ? Number(body.cost) : undefined,
      });
      return json({ ok: true });
    }
    if (path[0] === "locks" && path[1]) {
      await setLockFace(Number(path[1]), Boolean(body.face_enabled));
      return json({ ok: true });
    }
    if (path[0] === "cleaning" && path[1]) {
      if (body.status === "in_progress") {
        const { startCleaningJob } = await import("@/lib/cleaning");
        await startCleaningJob(Number(path[1]));
      } else {
        await verifyCleaningJob(Number(path[1]));
      }
      return json({ ok: true });
    }
    if (path[0] === "automations" && path[1] === "advance") {
      const { advanceAutomation } = await import("@/lib/automations");
      const run = await advanceAutomation(cleanText(body.code, 48));
      return json({ run });
    }
    if (path[0] === "campaigns" && path[1]) {
      const { updateCampaign } = await import("@/lib/automations");
      const campaign = await updateCampaign(Number(path[1]), {
        name: body.name != null ? cleanText(body.name, 120) : undefined,
        segment: body.segment != null ? cleanText(body.segment, 40) : undefined,
        trigger_kind: body.trigger_kind != null ? cleanText(body.trigger_kind, 40) : undefined,
        delay_days: body.delay_days != null ? Number(body.delay_days) : undefined,
        channel: body.channel != null ? cleanText(body.channel, 40) : undefined,
        subject_en: body.subject_en != null ? cleanText(body.subject_en, 180) : undefined,
        subject_es: body.subject_es != null ? cleanText(body.subject_es, 180) : undefined,
        body_en: body.body_en != null ? cleanMultiline(body.body_en, 800) : undefined,
        body_es: body.body_es != null ? cleanMultiline(body.body_es, 800) : undefined,
        active: typeof body.active === "boolean" ? body.active : undefined,
      });
      return json({ campaign });
    }
    if (path[0] === "tours" && path[1]) {
      await updateTourStatus(Number(path[1]), cleanText(body.status, 40) || "confirmed");
      return json({ ok: true });
    }
    if (path[0] === "crm" && path[1]) {
      await updateVipNotes(Number(path[1]), cleanMultiline(body.vip_notes, 1000));
      return json({ ok: true });
    }
    if (path[0] === "hosts" && path[1]) {
      const status = cleanText(body.status, 20);
      if (status !== "approved" && status !== "paused" && status !== "declined") {
        return json({ error: "Choose approve, pause, or decline" }, 400);
      }
      const application = await reviewHostApplication(Number(path[1]), status, cleanMultiline(body.review_notes, 500));
      return json({ application });
    }
    if (path[0] === "growth") {
      return json({
        growth: await updateGrowthSettings({
          next_property_name: body.next_property_name != null ? cleanText(body.next_property_name, 80) : undefined,
          target_amount: body.target_amount != null ? Number(body.target_amount) : undefined,
          cash_on_hand: body.cash_on_hand != null ? Number(body.cash_on_hand) : undefined,
          monthly_operating: body.monthly_operating != null ? Number(body.monthly_operating) : undefined,
          notes: body.notes != null ? cleanMultiline(body.notes, 500) : undefined,
        }),
      });
    }
    return json({ error: "Not found" }, 404);
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ path: string[] }> }) {
  try {
    const identity = await requireHost(request);
    if (identity instanceof Response) return identity;
    const { path } = await context.params;
    if (path[0] === "blocks" && path[1]) {
      await deleteBlock(Number(path[1]));
      return json({ ok: true });
    }
    if (path[0] === "seasonal" && path[1]) {
      await deleteSeasonalRate(Number(path[1]));
      return json({ ok: true });
    }
    return json({ error: "Not found" }, 404);
  } catch (error) {
    return fail(error);
  }
}
