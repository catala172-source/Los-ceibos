create table if not exists request_limits (
  bucket text primary key,
  hits integer not null default 0,
  window_start timestamptz not null default now()
);

update reservations set confirmation_code = 'LC-A17C4E90B2D85F31C8A0E4B7D19F2635' where confirmation_code = 'CV-OLIVE8';
update reservations set confirmation_code = 'LC-B28D5F01C3E964A2D9B1F5C8E20A3746' where confirmation_code = 'CV-GARDN4';
update reservations set confirmation_code = 'LC-C39E6012D4F075B3E0C2A6D9F31B4857' where confirmation_code = 'CV-STAY21';
update reservations set confirmation_code = 'LC-D40F7123E50186C4F1D3B7E0A42C5968' where confirmation_code = 'CV-GARDN9';
update reservations set confirmation_code = 'LC-E5108234F61297D5A2E4C8F1B53D6079' where confirmation_code = 'CV-PEND7';
update reservations set confirmation_code = 'LC-F6219345A72308E6B3F5D9A2C64E7180' where confirmation_code = 'CV-WEEK5';
update tour_reservations set confirmation_code = 'LC-172A3B4C5D6E7F8091A2B3C4D5E6F708' where confirmation_code = 'LC-TOUR8';

update partner_ledger set reference_code = 'LC-A17C4E90B2D85F31C8A0E4B7D19F2635' where reference_code = 'CV-OLIVE8';
update partner_ledger set reference_code = 'LC-172A3B4C5D6E7F8091A2B3C4D5E6F708' where reference_code = 'LC-TOUR8';
update dispatch_log set message = replace(message, 'CV-GARDN4', 'LC-B28D5F01C3E964A2D9B1F5C8E20A3746') where message like '%CV-GARDN4%';
update access_audit set detail = replace(detail, 'CV-OLIVE8', 'LC-A17C4E90B2D85F31C8A0E4B7D19F2635') where detail like '%CV-OLIVE8%';
update access_audit set detail = replace(detail, 'CV-GARDN4', 'LC-B28D5F01C3E964A2D9B1F5C8E20A3746') where detail like '%CV-GARDN4%';
update access_audit set detail = replace(detail, 'CV-STAY21', 'LC-C39E6012D4F075B3E0C2A6D9F31B4857') where detail like '%CV-STAY21%';
update access_audit set detail = replace(detail, 'CV-GARDN9', 'LC-D40F7123E50186C4F1D3B7E0A42C5968') where detail like '%CV-GARDN9%';
update access_audit set detail = replace(detail, 'CV-PEND7', 'LC-E5108234F61297D5A2E4C8F1B53D6079') where detail like '%CV-PEND7%';
update access_audit set detail = replace(detail, 'CV-WEEK5', 'LC-F6219345A72308E6B3F5D9A2C64E7180') where detail like '%CV-WEEK5%';

update reservations
set access_pin = lpad((100000 + floor(random() * 900000))::int::text, 6, '0')
where access_pin <> '';

update access_credentials c
set pin = r.access_pin
from reservations r
where c.reservation_id = r.id
  and r.access_pin <> '';
