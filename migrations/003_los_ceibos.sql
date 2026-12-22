alter table reservations add column if not exists guest_origin text not null default 'international';
alter table reservations add column if not exists access_pin text not null default '';
alter table reservations add column if not exists face_enrolled boolean not null default false;
alter table reservations add column if not exists checked_out_at timestamptz;

alter table rooms add column if not exists room_number text not null default '';
alter table rooms add column if not exists readiness text not null default 'ready';

create table if not exists smart_locks (
  id serial primary key,
  property_id integer not null references properties(id),
  room_id integer references rooms(id),
  name text not null,
  lock_kind text not null,
  provider text not null default 'simulated',
  online boolean not null default true,
  face_enabled boolean not null default false
);

create table if not exists access_credentials (
  id serial primary key,
  reservation_id integer not null references reservations(id),
  lock_id integer not null references smart_locks(id),
  pin text not null,
  valid_from timestamptz not null,
  valid_to timestamptz not null,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists access_audit (
  id serial primary key,
  lock_id integer references smart_locks(id),
  reservation_id integer references reservations(id),
  event_type text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists tour_products (
  id serial primary key,
  slug text not null unique,
  name text not null,
  name_es text not null,
  summary text not null,
  summary_es text not null,
  price_per_guest numeric(10,2) not null,
  duration_days integer not null default 5,
  excludes_flights boolean not null default true
);

create table if not exists tour_reservations (
  id serial primary key,
  tour_id integer not null references tour_products(id),
  confirmation_code text not null unique,
  guest_name text not null,
  guest_email text not null default '',
  guest_phone text not null default '',
  guest_origin text not null default 'us',
  start_date date not null,
  group_size integer not null default 2,
  total numeric(10,2) not null,
  status text not null default 'requested',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists cleaning_jobs (
  id serial primary key,
  reservation_id integer not null unique references reservations(id),
  room_id integer not null references rooms(id),
  cleaner_name text not null,
  cleaner_phone text not null,
  next_check_in date,
  status text not null default 'dispatched',
  photo_verified boolean not null default false,
  checklist jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists dispatch_log (
  id serial primary key,
  job_id integer references cleaning_jobs(id),
  channel text not null,
  recipient text not null,
  message text not null,
  status text not null default 'simulated_sent',
  created_at timestamptz not null default now()
);

create table if not exists partner_ledger (
  id serial primary key,
  direction text not null,
  reference_code text not null,
  guest_name text not null,
  gross_amount numeric(10,2) not null,
  commission_rate numeric(5,2) not null,
  commission_amount numeric(10,2) not null,
  partner_name text not null,
  status text not null default 'accrued',
  created_at timestamptz not null default now()
);

create table if not exists concierge_escalations (
  id serial primary key,
  guest_name text not null default '',
  guest_email text not null default '',
  locale text not null default 'en',
  message text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

update properties set
  name = 'Los Ceibos Orlando Sucursal',
  slug = 'los-ceibos-orlando',
  tagline = 'The US branch of Los Ceibos: a four-bedroom Orlando house hosting Bolivian and international guests.',
  description = 'Los Ceibos Orlando Sucursal is the United States branch of the Los Ceibos exchange. The host lives in this four-bedroom house and rents two upgraded rooms now. Rooms 3 and 4 stay in renovation and owner-upcoming until they are ready to list. Bolivian guests arrive here; US guests travel the other way, to Los Ceibos in Tarija.',
  address = '1842 Ceibo Palm Drive',
  city = 'Orlando',
  region = 'Florida',
  country = 'United States',
  photos = '["/images/orlando-home.jpg","/images/casa-exterior.jpg","/images/casa-living.jpg","/images/casa-patio.jpg","/images/kitchen.jpg","/images/breakfast.jpg"]'::jsonb,
  amenities = '["Smart-lock entry","Garden patio","Shared kitchen","Fast wifi","Free parking","Workspace","Washer","Breakfast basket"]'::jsonb,
  house_rules = '["Check-in from 3:00 pm with your time-bound PIN, checkout by 11:00 am","Quiet hours after 10:00 pm","No parties or events","No smoking indoors","Face check-in is optional; the PIN always works as fallback"]'::jsonb
where id = 1;

update rooms set
  name = 'Room 1 · Ceibo Suite',
  room_number = '1',
  description = 'The first upgraded room in the Orlando sucursal: a king suite with a private bath, garden light, and its own smart handle. Ready for Bolivian and international guests.',
  check_in_instructions = 'Front door and Room 1 both use the PIN on your booking, valid from 3:00 pm on arrival until 11:00 am on departure. Face check-in is optional. Wifi: LosCeibos-Guest.',
  readiness = 'ready'
where id = 1;

update rooms set
  name = 'Room 2 · Jardín',
  room_number = '2',
  description = 'A queen room opening to the courtyard, with teak floors, a private bath, and a smart handle tied to your stay window.',
  check_in_instructions = 'Use the garden door. Your booking PIN opens the front door and Room 2 only during your stay. Towels are in the teak cabinet.',
  readiness = 'ready'
where id = 2;

update rooms set
  name = 'Room 3 · Renovation',
  room_number = '3',
  readiness = 'turnover'
where id = 3;

update rooms set
  name = 'Room 4 · Owner upcoming',
  room_number = '4',
  readiness = 'ready'
where id = 4;

update reservations set guest_origin = 'bolivia' where confirmation_code in ('CV-OLIVE8', 'CV-STAY21', 'CV-PEND7');
update reservations set guest_origin = 'us' where confirmation_code in ('CV-GARDN9', 'CV-WEEK5');
update reservations set guest_origin = 'international' where confirmation_code = 'CV-GARDN4';
update reservations set access_pin = lpad((240000 + id * 17)::text, 6, '0') where access_pin = '';

update growth_settings set
  next_property_name = 'Second Orlando house',
  notes = 'Orlando room cash flow and Los Ceibos tour commissions fund Rooms 3 and 4, then the next property.'
where id = 1;

insert into smart_locks (property_id, room_id, name, lock_kind, provider, online, face_enabled)
select 1, null, 'Front door', 'front_door', 'simulated', true, true
where not exists (select 1 from smart_locks where lock_kind = 'front_door');

insert into smart_locks (property_id, room_id, name, lock_kind, provider, online, face_enabled)
select 1, r.id, 'Room ' || r.room_number || ' handle', 'room_handle', 'simulated', true, r.id in (1, 2)
from rooms r
where r.property_id = 1
  and not exists (select 1 from smart_locks s where s.room_id = r.id);

insert into access_credentials (reservation_id, lock_id, pin, valid_from, valid_to, status)
select res.id, lock.id, res.access_pin,
  (res.check_in::timestamp + interval '15 hours'),
  (res.check_out::timestamp + interval '11 hours'),
  case when res.status in ('canceled') then 'revoked' else 'active' end
from reservations res
join smart_locks lock on lock.lock_kind = 'front_door' or lock.room_id = res.room_id
where res.access_pin <> ''
  and not exists (
    select 1 from access_credentials c where c.reservation_id = res.id and c.lock_id = lock.id
  );

insert into access_audit (lock_id, reservation_id, event_type, detail)
select lock.id, res.id, 'pin_issued', 'Seeded time-bound PIN for ' || res.confirmation_code
from reservations res
join smart_locks lock on lock.room_id = res.room_id
where not exists (select 1 from access_audit a where a.reservation_id = res.id and a.event_type = 'pin_issued');

insert into tour_products (slug, name, name_es, summary, summary_es, price_per_guest, duration_days, excludes_flights)
select
  'bolivia-5-day',
  'Bolivia 5-Day Luxury Experience',
  'Experiencia de lujo de 5 días en Bolivia',
  'Five days based at Los Ceibos, the 5-star hotel in Tarija, with high-altitude vineyards and an Altiplano day. About $5,000 per guest, excluding flights.',
  'Cinco días con base en Los Ceibos, el hotel 5 estrellas de Tarija, con viñedos de altura y un día en el Altiplano. Unos $5,000 por huésped, sin vuelos.',
  5000, 5, true
where not exists (select 1 from tour_products where slug = 'bolivia-5-day');

insert into tour_reservations (
  tour_id, confirmation_code, guest_name, guest_email, guest_phone, guest_origin, start_date, group_size, total, status, notes
)
select id, 'LC-TOUR8', 'Amelia Hart', 'amelia@example.com', '407-555-0144', 'us', current_date + 40, 2, 10000, 'confirmed',
  'US guests traveling to Los Ceibos Tarija.'
from tour_products
where slug = 'bolivia-5-day'
  and not exists (select 1 from tour_reservations where confirmation_code = 'LC-TOUR8');

insert into partner_ledger (direction, reference_code, guest_name, gross_amount, commission_rate, commission_amount, partner_name, status)
select 'bolivia_to_orlando', 'CV-OLIVE8', 'Mara Ellison', 901, 8, 72.08, 'Los Ceibos Tarija', 'accrued'
where not exists (select 1 from partner_ledger where reference_code = 'CV-OLIVE8');

insert into partner_ledger (direction, reference_code, guest_name, gross_amount, commission_rate, commission_amount, partner_name, status)
select 'us_to_tarija', 'LC-TOUR8', 'Amelia Hart', 10000, 12, 1200, 'Los Ceibos Tarija', 'accrued'
where not exists (select 1 from partner_ledger where reference_code = 'LC-TOUR8');

insert into cleaning_jobs (reservation_id, room_id, cleaner_name, cleaner_phone, next_check_in, status, photo_verified, checklist)
select res.id, res.room_id, 'Lucía Méndez', '407-555-0190', res.check_out, 'verified', true,
  '["clean","linens","restock","inspect","photo"]'::jsonb
from reservations res
where res.confirmation_code = 'CV-GARDN4'
  and not exists (select 1 from cleaning_jobs j where j.reservation_id = res.id);

insert into dispatch_log (job_id, channel, recipient, message, status)
select j.id, 'whatsapp', 'Lucía Méndez', 'Turnover complete for Room 2 after CV-GARDN4.', 'simulated_sent'
from cleaning_jobs j
join reservations res on res.id = j.reservation_id
where res.confirmation_code = 'CV-GARDN4'
  and not exists (select 1 from dispatch_log d where d.job_id = j.id);
