begin;

create or replace function public.submit_protection_request(
  request_id uuid, customer_name text, customer_email text, selected_plan text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  price_cents integer;
  period text;
  clean_name text := btrim(customer_name);
  clean_email text := btrim(customer_email);
begin
  if request_id is null or clean_name is null or char_length(clean_name) not between 1 and 100
    or clean_email is null or char_length(clean_email) > 254
    or clean_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise exception 'Enter a valid name and email.' using errcode = '22023';
  end if;

  case selected_plan
    when 'every-step' then price_cents := 49999; period := 'year';
    when 'home-and-heart' then price_cents := 9999; period := 'month';
    when 'grace' then price_cents := 2999; period := 'month';
    when 'sacred-light' then price_cents := 1999; period := 'month';
    else raise exception 'Choose a valid plan.' using errcode = '22023';
  end case;

  insert into public.protection_requests (id, full_name, email, plan_code, amount_cents, billing_period)
  values (request_id, clean_name, clean_email, selected_plan, price_cents, period)
  on conflict (id) do nothing;
end;
$$;

update public.protection_requests
set billing_period = 'month'
where plan_code = 'sacred-light' and amount_cents = 1999 and billing_period = 'year';

commit;
