export type RoomStatus = "active" | "renovation" | "owner" | "inactive";
export type ReservationStatus = "pending" | "confirmed" | "checked_in" | "checked_out" | "completed" | "canceled";
export type TaskStatus = "todo" | "in_progress" | "done";

export type Property = {
  id: number;
  name: string;
  slug: string;
  property_type: string;
  tagline: string;
  description: string;
  address: string;
  city: string;
  region: string;
  country: string;
  photos: string[];
  amenities: string[];
  house_rules: string[];
};

export type Room = {
  id: number;
  property_id: number;
  name: string;
  slug: string;
  room_type: string;
  status: RoomStatus;
  description: string;
  bed_setup: string;
  bedrooms: number;
  bathrooms: number;
  max_guests: number;
  photos: string[];
  amenities: string[];
  base_rate: number;
  weekend_rate: number;
  cleaning_fee: number;
  min_nights: number;
  stay_discount_nights: number;
  stay_discount_percent: number;
  weekly_discount_percent: number;
  instant_book: boolean;
  check_in_instructions: string;
  upgrade_budget: number;
  sort_order: number;
  room_number: string;
  readiness: string;
  property_name?: string;
  property_slug?: string;
  city?: string;
  region?: string;
};

export type SeasonalRate = {
  id: number;
  room_id: number;
  name: string;
  start_date: string;
  end_date: string;
  nightly_rate: number;
  weekend_rate: number;
};

export type Reservation = {
  id: number;
  room_id: number;
  confirmation_code: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  guests: number;
  check_in: string;
  check_out: string;
  status: ReservationStatus;
  nightly_subtotal: number;
  discount_amount: number;
  cleaning_fee: number;
  total: number;
  special_requests: string;
  host_notes: string;
  source: string;
  guest_origin: string;
  access_pin: string;
  face_enrolled: boolean;
  room_name?: string;
  property_name?: string;
  check_in_instructions?: string;
};

export type CalendarBlock = {
  id: number;
  room_id: number;
  start_date: string;
  end_date: string;
  reason: string;
};

export type Review = {
  id: number;
  room_id: number;
  guest_name: string;
  rating: number;
  comment: string;
  stay_label: string;
};

export type Quote = {
  nights: number;
  nightlyLines: { date: string; rate: number; weekend: boolean; seasonal: boolean }[];
  nightlySubtotal: number;
  discountPercent: number;
  discountAmount: number;
  cleaningFee: number;
  total: number;
  minNights: number;
};

export type UpgradeTask = {
  id: number;
  room_id: number;
  title: string;
  cost: number;
  done: boolean;
  sort_order: number;
};

export type HousekeepingTask = {
  id: number;
  room_id: number;
  reservation_id: number | null;
  task_type: string;
  due_date: string;
  status: TaskStatus;
  notes: string;
  room_name?: string;
  guest_name?: string;
};
