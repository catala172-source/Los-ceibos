create table if not exists guest_profiles (
  id serial primary key,
  email text not null unique,
  name text not null default '',
  phone text not null default '',
  whatsapp text not null default '',
  nationality text not null default '',
  city text not null default '',
  guest_origin text not null default 'international',
  preferred_language text not null default 'en',
  interests jsonb not null default '[]'::jsonb,
  dietary text not null default '',
  room_preferences text not null default '',
  marketing_opt_in boolean not null default false,
  vip_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table reservations add column if not exists whatsapp text not null default '';
alter table reservations add column if not exists nationality text not null default '';
alter table reservations add column if not exists city text not null default '';
alter table reservations add column if not exists preferred_language text not null default 'en';
alter table reservations add column if not exists interests jsonb not null default '[]'::jsonb;
alter table reservations add column if not exists dietary text not null default '';
alter table reservations add column if not exists room_preferences text not null default '';
alter table reservations add column if not exists marketing_opt_in boolean not null default false;

alter table tour_reservations add column if not exists whatsapp text not null default '';
alter table tour_reservations add column if not exists nationality text not null default '';
alter table tour_reservations add column if not exists city text not null default '';
alter table tour_reservations add column if not exists preferred_language text not null default 'en';
alter table tour_reservations add column if not exists interests jsonb not null default '[]'::jsonb;
alter table tour_reservations add column if not exists dietary text not null default '';
alter table tour_reservations add column if not exists room_preferences text not null default '';
alter table tour_reservations add column if not exists marketing_opt_in boolean not null default false;

alter table properties add column if not exists host_application_id integer;
alter table properties add column if not exists network_status text not null default 'owned';

create table if not exists overflow_inventory (
  id serial primary key,
  kind text not null,
  name text not null,
  city text not null,
  country text not null,
  summary text not null default '',
  nightly_rate numeric(10,2) not null default 0,
  photo text not null default '',
  property_id integer references properties(id),
  active boolean not null default true
);

create table if not exists overflow_referrals (
  id serial primary key,
  inventory_id integer not null references overflow_inventory(id),
  confirmation_code text not null unique,
  guest_name text not null,
  guest_email text not null default '',
  guest_phone text not null default '',
  guest_origin text not null default 'international',
  check_in date not null,
  check_out date not null,
  guests integer not null default 1,
  total numeric(10,2) not null default 0,
  status text not null default 'referred',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists host_applications (
  id serial primary key,
  name text not null,
  email text not null,
  phone text not null default '',
  whatsapp text not null default '',
  city text not null default '',
  country text not null default '',
  property_name text not null,
  property_type text not null default 'house',
  rooms_count integer not null default 1,
  availability_notes text not null default '',
  preferred_language text not null default 'en',
  status text not null default 'pending',
  property_id integer references properties(id),
  review_notes text not null default '',
  created_at timestamptz not null default now()
);

insert into guest_profiles (email, name, phone, whatsapp, nationality, city, guest_origin, preferred_language, interests, dietary, room_preferences, marketing_opt_in, vip_notes)
select distinct on (lower(guest_email))
  lower(guest_email), guest_name, guest_phone, guest_phone,
  case when guest_origin = 'bolivia' then 'Bolivia' when guest_origin = 'us' then 'United States' else 'International' end,
  case when guest_origin = 'bolivia' then 'Santa Cruz' when guest_origin = 'us' then 'Orlando' else '' end,
  guest_origin,
  case when guest_origin = 'bolivia' then 'es' else 'en' end,
  case when guest_origin = 'bolivia' then '["Orlando Leisure","Business"]'::jsonb else '["Wine","Archaeology"]'::jsonb end,
  '', '', guest_origin = 'bolivia', ''
from reservations
where guest_email <> ''
order by lower(guest_email), id
on conflict (email) do nothing;

insert into guest_profiles (email, name, phone, nationality, city, guest_origin, preferred_language, interests, marketing_opt_in)
select lower(guest_email), guest_name, guest_phone, 'United States', 'Miami', 'us', 'en', '["Wine","Archaeology"]'::jsonb, true
from tour_reservations
where guest_email <> ''
on conflict (email) do nothing;

update guest_profiles set vip_notes = 'Repeat Bolivian guest. Prefers Spanish check-in notes.'
where email = 'mara@example.com' and vip_notes = '';

insert into overflow_inventory (kind, name, city, country, summary, nightly_rate, photo, active)
select 'tarija_hotel', 'Los Ceibos Boutique Hotel', 'Tarija', 'Bolivia',
  '5-star partner hotel in Tarija. Use this when the Orlando sucursal rooms are full and the guest can travel the other direction.',
  280, '/images/hotel-lobby.jpg', true
where not exists (select 1 from overflow_inventory where kind = 'tarija_hotel');

insert into host_applications (
  name, email, phone, whatsapp, city, country, property_name, property_type, rooms_count, availability_notes, preferred_language, status
)
select 'Camila Rojas', 'camila@example.com', '407-555-0166', '407-555-0166', 'Winter Park', 'United States',
  'Winter Park Garden House', 'house', 2, 'Available most weekends and holiday weeks. Owner lives on site.', 'es', 'pending'
where not exists (select 1 from host_applications where email = 'camila@example.com');
