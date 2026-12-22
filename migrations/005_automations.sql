create table if not exists automation_campaigns (
  id serial primary key,
  slug text not null unique,
  name text not null,
  segment text not null default 'all',
  trigger_kind text not null,
  delay_days integer not null default 0,
  channel text not null default 'email',
  subject_en text not null default '',
  subject_es text not null default '',
  body_en text not null default '',
  body_es text not null default '',
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists automation_runs (
  id serial primary key,
  kind text not null,
  reference_code text not null unique,
  guest_email text not null default '',
  guest_name text not null default '',
  guest_origin text not null default 'international',
  preferred_language text not null default 'en',
  status text not null default 'active',
  current_stage text not null default 'booking_confirmed',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists automation_stages (
  id serial primary key,
  run_id integer not null references automation_runs(id),
  stage_key text not null,
  status text not null default 'pending',
  detail text not null default '',
  started_at timestamptz,
  completed_at timestamptz,
  unique (run_id, stage_key)
);

create table if not exists automation_events (
  id serial primary key,
  run_id integer not null references automation_runs(id),
  stage_key text not null,
  event_type text not null,
  message text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists marketing_deliveries (
  id serial primary key,
  run_id integer not null references automation_runs(id),
  campaign_id integer references automation_campaigns(id),
  guest_email text not null default '',
  segment text not null default 'all',
  channel text not null default 'email',
  language text not null default 'en',
  subject text not null default '',
  body text not null default '',
  status text not null default 'queued',
  scheduled_for date,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);

insert into automation_campaigns (slug, name, segment, trigger_kind, delay_days, channel, subject_en, subject_es, body_en, body_es)
select 'thank-you-day-1', 'Day +1 thank-you and review', 'all', 'day_plus_1', 1, 'email',
  'Thank you for staying with Los Ceibos',
  'Gracias por hospedarte en Los Ceibos',
  'Thank you for your stay. We would love a short review of the room, the PIN arrival, and the welcome.',
  'Gracias por su estadía. Nos encantaría una reseña breve de la habitación, el PIN de llegada y la bienvenida.'
where not exists (select 1 from automation_campaigns where slug = 'thank-you-day-1');

insert into automation_campaigns (slug, name, segment, trigger_kind, delay_days, channel, subject_en, subject_es, body_en, body_es)
select 'orlando-return-bolivia', 'Orlando return-stay perk', 'bolivia', 'day_plus_14', 14, 'email',
  'A return Orlando stay is waiting',
  'Una estadía de regreso en Orlando le espera',
  'Bolivian guests receive a direct-booking perk on the next Los Ceibos Orlando sucursal stay.',
  'Los huéspedes bolivianos reciben un beneficio de reserva directa en la próxima estadía en la sucursal de Orlando.'
where not exists (select 1 from automation_campaigns where slug = 'orlando-return-bolivia');

insert into automation_campaigns (slug, name, segment, trigger_kind, delay_days, channel, subject_en, subject_es, body_en, body_es)
select 'bolivia-tour-us', 'Bolivia vineyard and archaeology tour', 'us', 'day_plus_14', 14, 'email',
  'The 5-day Los Ceibos Bolivia journey',
  'El viaje de 5 días de Los Ceibos en Bolivia',
  'US guests are invited to the 5-day $5,000 Bolivia vineyard and archaeology experience, excluding flights.',
  'Los huéspedes de EE. UU. están invitados a la experiencia de 5 días en Bolivia por $5,000, sin vuelos.'
where not exists (select 1 from automation_campaigns where slug = 'bolivia-tour-us');

insert into automation_campaigns (slug, name, segment, trigger_kind, delay_days, channel, subject_en, subject_es, body_en, body_es)
select 'seasonal-offer', 'Seasonal direct-booking offer', 'all', 'seasonal', 30, 'email',
  'A seasonal Los Ceibos offer',
  'Una oferta de temporada de Los Ceibos',
  'Seasonal dates are open for a direct booking at the Orlando sucursal or the Tarija journey.',
  'Hay fechas de temporada para reservar directo en la sucursal de Orlando o el viaje a Tarija.'
where not exists (select 1 from automation_campaigns where slug = 'seasonal-offer');

insert into automation_campaigns (slug, name, segment, trigger_kind, delay_days, channel, subject_en, subject_es, body_en, body_es)
select 'gap-night-flash', 'Gap-night flash deal', 'all', 'gap_night', 21, 'whatsapp',
  'A gap night just opened',
  'Se abrió una noche libre',
  'A short gap between stays is open. Book direct for the flash rate.',
  'Hay un hueco corto entre estadías. Reserve directo con la tarifa flash.'
where not exists (select 1 from automation_campaigns where slug = 'gap-night-flash');

insert into automation_campaigns (slug, name, segment, trigger_kind, delay_days, channel, subject_en, subject_es, body_en, body_es)
select 'referral-reward', 'Referral reward', 'all', 'referral', 21, 'email',
  'Share Los Ceibos and receive a referral reward',
  'Comparta Los Ceibos y reciba una recompensa por referido',
  'Refer a guest to Orlando or the Bolivia tour and both stays receive a referral reward.',
  'Refiera a un huésped a Orlando o al tour de Bolivia y ambas estadías reciben una recompensa.'
where not exists (select 1 from automation_campaigns where slug = 'referral-reward');
