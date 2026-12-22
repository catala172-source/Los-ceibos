import type { Reservation, Room } from "./types";
import type { AutomationRun } from "./automations";

export function publicRoomView(room: Room) {
  const { check_in_instructions: _instructions, upgrade_budget: _budget, ...safe } = room;
  return safe;
}

function redactSecrets(text: string) {
  return text
    .replace(/\bPIN\s+\d{4,8}(?:\s+issued)?\b/gi, "PIN issued")
    .replace(/\b\d{6}\b/g, "••••••");
}

export function guestStayView(reservation: Reservation) {
  return {
    id: reservation.id,
    room_id: reservation.room_id,
    confirmation_code: reservation.confirmation_code,
    guest_name: reservation.guest_name,
    guests: reservation.guests,
    check_in: reservation.check_in,
    check_out: reservation.check_out,
    status: reservation.status,
    nightly_subtotal: reservation.nightly_subtotal,
    discount_amount: reservation.discount_amount,
    cleaning_fee: reservation.cleaning_fee,
    total: reservation.total,
    special_requests: reservation.special_requests,
    source: reservation.source,
    guest_origin: reservation.guest_origin,
    access_pin: reservation.access_pin,
    face_enrolled: reservation.face_enrolled,
    room_name: reservation.room_name,
    property_name: reservation.property_name,
    check_in_instructions: reservation.check_in_instructions,
  };
}

export function guestTourView(tour: {
  confirmation_code: string;
  guest_name: string;
  start_date: string;
  group_size: number;
  total: number;
  status: string;
  notes: string;
  tour_name?: string;
}) {
  return {
    confirmation_code: tour.confirmation_code,
    guest_name: tour.guest_name,
    start_date: tour.start_date,
    group_size: tour.group_size,
    total: tour.total,
    status: tour.status,
    notes: tour.notes,
    tour_name: tour.tour_name,
  };
}

export function guestAccessView(access: {
  pin: string;
  face_enrolled: boolean;
  valid_from: string;
  valid_to: string;
}) {
  return {
    pin: access.pin,
    face_enrolled: access.face_enrolled,
    valid_from: access.valid_from,
    valid_to: access.valid_to,
  };
}

export function guestAutomationView(run: AutomationRun) {
  return {
    reference_code: run.reference_code,
    status: run.status,
    current_stage: run.current_stage,
    stages: run.stages.map((stage) => ({
      stage_key: stage.stage_key,
      status: stage.status,
      detail: redactSecrets(stage.detail),
    })),
    deliveries: run.deliveries.map((item) => ({
      id: item.id,
      subject: item.subject,
      status: item.status,
      channel: item.channel,
      scheduled_for: item.scheduled_for,
    })),
  };
}
