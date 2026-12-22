insert into properties (
  name, slug, property_type, tagline, description, address, city, region, country, photos, amenities, house_rules
) values (
  'Casa Vista — 4-Bedroom House',
  'casa-vista',
  'house',
  'A sunlit hillside house, two rooms open for guests, two more coming online.',
  'Casa Vista is a four-bedroom house bought to live in and to host. Two rooms have already been upgraded into quiet guest suites with private baths, garden light, and a proper welcome. The remaining rooms are being brought up to the same standard, one renovation at a time, so the house can keep earning and fund the next property.',
  '418 Olive Hill Road',
  'Santa Barbara',
  'California',
  'United States',
  '["/images/mediterranean.jpg","/images/casa-exterior.jpg","/images/casa-living.jpg","/images/casa-patio.jpg","/images/kitchen.jpg","/images/breakfast.jpg"]'::jsonb,
  '["Garden patio","Shared kitchen","Fast wifi","Free parking","Workspace","Breakfast basket","Washer","Outdoor dining"]'::jsonb,
  '["Check-in from 3:00 pm, checkout by 11:00 am","Quiet hours after 10:00 pm","No parties or events","No smoking indoors","Please leave shared spaces as you found them"]'::jsonb
);

insert into rooms (
  property_id, name, slug, room_type, status, description, bed_setup, bedrooms, bathrooms, max_guests,
  photos, amenities, base_rate, weekend_rate, cleaning_fee, min_nights, stay_discount_nights,
  stay_discount_percent, weekly_discount_percent, instant_book, check_in_instructions, upgrade_budget, sort_order
) values
(
  1, 'Olive Suite', 'olive-suite', 'suite', 'active',
  'The first room we upgraded: a king suite with garden light, a writing desk, and a private bath finished in warm stone. It is the quietest room in the house and the one guests return to.',
  'King bed', 1, 1, 2,
  '["/images/olive-suite.jpg","/images/olive-bath.jpg","/images/casa-living.jpg"]'::jsonb,
  '["Private bath","King bed","Garden view","Desk","Air conditioning","Blackout curtains","Rain shower"]'::jsonb,
  189, 229, 65, 2, 5, 8, 12, true,
  'The lockbox is on the garden gate, left of the olive tree. Code arrives the morning of arrival. Suite is upstairs, first door on the right. Wifi: CasaVista-Guest.',
  0, 1
),
(
  1, 'Garden Room', 'garden-room', 'private_room', 'active',
  'A queen room that opens toward the courtyard, with teak floors, a deep window seat, and a private bath. Ideal for a slower stay: coffee on the step, then the walk into town.',
  'Queen bed', 1, 1, 2,
  '["/images/garden-room.jpg","/images/garden-detail.jpg","/images/courtyard-room.jpg"]'::jsonb,
  '["Private bath","Queen bed","Courtyard access","Workspace","Air conditioning","Garden view"]'::jsonb,
  149, 179, 55, 2, 5, 10, 14, true,
  'Use the side garden door. The keypad code is sent the morning of arrival. Garden Room is the first door past the courtyard. Towels are in the teak cabinet.',
  0, 2
),
(
  1, 'The Loft', 'the-loft', 'private_room', 'renovation',
  'The third bedroom, currently in renovation. New bath, lighting, and storage are underway so it can join the guest rooms as soon as the checklist is complete.',
  'Queen bed', 1, 1, 2,
  '["/images/loft-reno.jpg","/images/casa-living.jpg"]'::jsonb,
  '["Queen bed","Planned private bath","Upper floor"]'::jsonb,
  139, 169, 50, 2, 5, 8, 12, true,
  'Check-in details will be added when The Loft opens.',
  8500, 3
),
(
  1, 'Courtyard Room', 'courtyard-room', 'private_room', 'owner',
  'Currently held as the owner room. The plan is to furnish it to guest standard after The Loft opens, then list it as the fourth bookable room.',
  'Queen bed', 1, 1, 2,
  '["/images/courtyard-bed.jpg","/images/courtyard-room.jpg"]'::jsonb,
  '["Queen bed","Courtyard access","Natural light"]'::jsonb,
  129, 159, 45, 2, 5, 8, 12, false,
  'Owner room. Check-in notes will be written before this room is listed.',
  6200, 4
);

insert into seasonal_rates (room_id, name, start_date, end_date, nightly_rate, weekend_rate) values
  (1, 'High season', current_date + 28, current_date + 56, 219, 259),
  (2, 'High season', current_date + 28, current_date + 56, 174, 209);

insert into upgrade_tasks (room_id, title, cost, done, sort_order) values
  (3, 'Replace bath fixtures and retile shower', 2800, true, 1),
  (3, 'New lighting, blackout shades, and outlets', 1450, true, 2),
  (3, 'Queen bed, linens, and bedside tables', 1200, false, 3),
  (3, 'Paint, rugs, and styling', 950, false, 4),
  (3, 'Final inspection and photography', 400, false, 5),
  (4, 'Refresh paint and repair courtyard door', 900, false, 1),
  (4, 'Queen bed, linens, and storage', 1400, false, 2),
  (4, 'Private bath hardware and lighting', 2100, false, 3),
  (4, 'Photography and listing copy', 350, false, 4);

insert into reservations (
  room_id, confirmation_code, guest_name, guest_email, guest_phone, guests, check_in, check_out, status,
  nightly_subtotal, discount_amount, cleaning_fee, total, special_requests, host_notes, source
) values
  (1, 'CV-OLIVE8', 'Mara Ellison', 'mara@example.com', '805-555-0142', 2, current_date - 21, current_date - 17, 'completed',
    836, 0, 65, 901, 'Late arrival after 8.', 'Left a handwritten thank-you. Repeat guest potential.', 'guest'),
  (2, 'CV-GARDN4', 'Jonah Hale', 'jonah@example.com', '805-555-0198', 2, current_date - 12, current_date - 9, 'completed',
    477, 0, 55, 532, '', 'Asked about a longer stay in spring.', 'guest'),
  (1, 'CV-STAY21', 'Priya Raman', 'priya@example.com', '805-555-0110', 2, current_date - 1, current_date + 2, 'checked_in',
    647, 0, 65, 712, 'Celebrating an anniversary.', 'Sparkling water in the suite. Extra towels delivered.', 'guest'),
  (2, 'CV-GARDN9', 'Elena Voss', 'elena@example.com', '805-555-0177', 1, current_date + 3, current_date + 6, 'confirmed',
    477, 0, 55, 532, 'Arriving by train.', '', 'guest'),
  (1, 'CV-PEND7', 'Chris Adeyemi', 'chris@example.com', '805-555-0164', 2, current_date + 10, current_date + 13, 'pending',
    647, 0, 65, 712, 'Would like the earlier check-in if the suite is ready.', 'Waiting on host approval.', 'guest'),
  (2, 'CV-WEEK5', 'Hannah Cole', 'hannah@example.com', '805-555-0133', 2, current_date + 16, current_date + 21, 'confirmed',
    835, 83.50, 55, 806.50, 'Five-night stay.', 'Length-of-stay discount applied.', 'guest');

insert into calendar_blocks (room_id, start_date, end_date, reason) values
  (2, current_date + 24, current_date + 26, 'Garden door hardware');

insert into reviews (room_id, reservation_id, guest_name, rating, comment, stay_label) values
  (1, 1, 'Mara Ellison', 5, 'The Olive Suite felt like a small hotel room inside a real house. Quiet, beautifully finished, and the garden in the morning was the whole point of the trip.', 'November stay'),
  (1, 1, 'Luis Ortega', 5, 'Clear check-in, excellent bed, and hosts who answered quickly without hovering. We would book the suite again.', 'October stay'),
  (2, 2, 'Jonah Hale', 5, 'Garden Room is warm and unfussy. Coffee on the courtyard step, then a walk into town. Exactly the pace we wanted.', 'Recent stay'),
  (2, 2, 'Amelia Cho', 4, 'Lovely room and a thoughtful breakfast basket. The only note is that weekend evenings in the shared kitchen can be lively, in a good way.', 'September stay');

insert into housekeeping_tasks (room_id, reservation_id, task_type, due_date, status, notes) values
  (1, 3, 'clean', current_date + 2, 'todo', 'Anniversary stay. Reset suite fully.'),
  (1, 3, 'linens', current_date + 2, 'todo', ''),
  (1, 3, 'restock', current_date + 2, 'todo', 'Coffee, water, bath amenities.'),
  (1, 3, 'inspect', current_date + 2, 'todo', ''),
  (2, 4, 'clean', current_date + 6, 'todo', ''),
  (2, 4, 'linens', current_date + 6, 'todo', ''),
  (2, 4, 'restock', current_date + 6, 'todo', ''),
  (2, 4, 'inspect', current_date + 6, 'todo', '');

insert into growth_settings (id, next_property_name, target_amount, cash_on_hand, monthly_operating, notes) values
  (1, 'Harbor House', 120000, 28600, 1450, 'Cash flow from the two open rooms is reserved for the remaining upgrades, then the down payment on the next house.');
