insert into public.station_rates (station_id, branch_id, label, duration_minutes, price, is_extra_hour, is_active, sort_order, note)
select station_id, branch_id, '1 hour free (Diwali)', 60, 0, false, true, 0, 'Diwali offer: 10 AM–4 PM only, 2–30 Nov'
from public.station_rates where id = '6a8d235d-30c8-4155-a970-4e96d0697a36'
and not exists (select 1 from public.station_rates where label = '1 hour free (Diwali)');