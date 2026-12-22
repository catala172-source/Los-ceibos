create table if not exists properties (
  id serial primary key,
  name text not null,
  slug text not null unique,
  property_type text not null default 'house',
  tagline text not null default '',
  description text not null default '',
  address text not null default '',
  city text not null default '',
  region text not null default '',
  country text not null default 'United States',
  photos jsonb not null default '[]'::jsonb,
  amenities jsonb not null default '[]'::jsonb,
  house_rules jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists rooms (
  id serial primary key,
  property_id integer not null references properties(id),
  name text not null,
  slug text not null,
  room_type text not null default 'private_room',
  status text not null default 'active',
  description text not null default '',
  bed_setup text not null default '',
  bedrooms integer not null default 1,
  bathrooms numeric(4,1) not null default 1,
  max_guests integer not null default 2,
  photos jsonb not null default '[]'::jsonb,
  amenities jsonb not null default '[]'::jsonb,
  base_rate numeric(10,2) not null default 120,
  weekend_rate numeric(10,2) not null default 150,
  cleaning_fee numeric(10,2) not null default 45,
  min_nights integer not null default 2,
  stay_discount_nights integer not null default 5,
  stay_discount_percent numeric(5,2) not null default 8,
  weekly_discount_percent numeric(5,2) not null default 12,
  instant_book boolean not null default true,
  check_in_instructions text not null default '',
  upgrade_budget numeric(10,2) not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (property_id, slug)
);

create table if not exists seasonal_rates (
  id serial primary key,
  room_id integer not null references rooms(id),
  name text not null,
  start_date date not null,
  end_date date not null,
  nightly_rate numeric(10,2) not null,
  weekend_rate numeric(10,2) not null
);

create table if not exists upgrade_tasks (
  id serial primary key,
  room_id integer not null references rooms(id),
  title text not null,
  cost numeric(10,2) not null default 0,
  done boolean not null default false,
  sort_order integer not null default 0
);

create table if not exists reservations (
  id serial primary key,
  room_id integer not null references rooms(id),
  confirmation_code text not null unique,
  guest_name text not null,
  guest_email text not null default '',
  guest_phone text not null default '',
  guests integer not null default 1,
  check_in date not null,
  check_out date not null,
  status text not null default 'pending',
  nightly_subtotal numeric(10,2) not null default 0,
  discount_amount numeric(10,2) not null default 0,
  cleaning_fee numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  special_requests text not null default '',
  host_notes text not null default '',
  source text not null default 'guest',
  created_at timestamptz not null default now(),
  check (check_out > check_in)
);

create table if not exists calendar_blocks (
  id serial primary key,
  room_id integer not null references rooms(id),
  start_date date not null,
  end_date date not null,
  reason text not null default 'Blocked',
  created_at timestamptz not null default now(),
  check (end_date > start_date)
);

create table if not exists reviews (
  id serial primary key,
  room_id integer not null references rooms(id),
  reservation_id integer references reservations(id),
  guest_name text not null,
  rating integer not null,
  comment text not null,
  stay_label text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists housekeeping_tasks (
  id serial primary key,
  room_id integer not null references rooms(id),
  reservation_id integer references reservations(id),
  task_type text not null,
  due_date date not null,
  status text not null default 'todo',
  notes text not null default '',
  unique (reservation_id, task_type)
);

create table if not exists growth_settings (
  id integer primary key,
  next_property_name text not null,
  target_amount numeric(12,2) not null,
  cash_on_hand numeric(12,2) not null default 0,
  monthly_operating numeric(10,2) not null default 0,
  notes text not null default ''
);

create index if not exists reservations_room_dates_idx on reservations (room_id, check_in, check_out);
create index if not exists calendar_blocks_room_dates_idx on calendar_blocks (room_id, start_date, end_date);
create index if not exists rooms_property_idx on rooms (property_id);
