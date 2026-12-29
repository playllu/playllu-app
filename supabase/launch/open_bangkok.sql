-- Opens Bangkok on Playllu. Run ONCE, after the Playllu app is live and
-- Bangkok's Stripe keys are in Vercel (STRIPE_SECRET_KEY_BANGKOK,
-- NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_BANGKOK, STRIPE_WEBHOOK_SECRET_BANGKOK).
--
-- Not a migration on purpose: the Hraj Fotbal app lists every pass tier it
-- finds, so these must not exist while that app is still the live one.
begin;

insert into public.pass_tiers (city, games, price_czk, credited_czk, validity_days) values
  ('bangkok',  5, 1400, 1500, 30),
  ('bangkok',  8, 2080, 2400, 45),
  ('bangkok', 12, 2880, 3600, 60),
  ('bangkok', 20, 4400, 6000, 90)
on conflict (city, games) do update
  set price_czk = excluded.price_czk, credited_czk = excluded.credited_czk, validity_days = excluded.validity_days;

update public.cities set status = 'live' where slug = 'bangkok';

commit;
