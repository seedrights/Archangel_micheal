begin;

create table public.protection_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.protection_requests (
  id uuid primary key,
  full_name text not null check (char_length(full_name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  plan_code text not null check (plan_code in ('every-step', 'home-and-heart', 'grace', 'sacred-light')),
  amount_cents integer not null check (amount_cents > 0),
  billing_period text not null check (billing_period in ('month', 'year')),
  status text not null default 'pending' check (status in ('pending', 'approved')),
  created_at timestamptz not null default now(),
  paid_on date,
  approved_at timestamptz,
  approved_by uuid references auth.users(id) on delete set null,
  check (
    (status = 'pending' and paid_on is null and approved_at is null)
    or (status = 'approved' and paid_on is not null and approved_at is not null)
  )
);

create index protection_requests_created_at_idx on public.protection_requests (created_at desc, id);

alter table public.protection_admins enable row level security;
alter table public.protection_requests enable row level security;

revoke all on public.protection_admins, public.protection_requests from public, anon, authenticated;
grant select on public.protection_requests to authenticated;

create function public.can_review_protection_requests()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.protection_admins where user_id = (select auth.uid())
  );
$$;

revoke all on function public.can_review_protection_requests() from public, anon, authenticated;
grant execute on function public.can_review_protection_requests() to authenticated;

create policy "Admins can read protection requests"
on public.protection_requests for select to authenticated
using ((select public.can_review_protection_requests()));

create function public.submit_protection_request(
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
    when 'sacred-light' then price_cents := 1999; period := 'year';
    else raise exception 'Choose a valid plan.' using errcode = '22023';
  end case;

  insert into public.protection_requests (id, full_name, email, plan_code, amount_cents, billing_period)
  values (request_id, clean_name, clean_email, selected_plan, price_cents, period)
  on conflict (id) do nothing;
end;
$$;

revoke all on function public.submit_protection_request(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_protection_request(uuid, text, text, text) to anon, authenticated;

create function public.approve_protection_request(request_id uuid, payment_date date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_review_protection_requests() then
    raise exception 'Admin access required.' using errcode = '42501';
  end if;
  if payment_date is null or payment_date > current_date + 1 then
    raise exception 'Enter a valid payment date.' using errcode = '22023';
  end if;

  update public.protection_requests
  set status = 'approved', paid_on = payment_date, approved_at = now(), approved_by = auth.uid()
  where id = request_id and status = 'pending';

  if not found then
    raise exception 'This request is no longer pending.' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.approve_protection_request(uuid, date) from public, anon, authenticated;
grant execute on function public.approve_protection_request(uuid, date) to authenticated;

commit;
