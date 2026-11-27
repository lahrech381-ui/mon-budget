-- =====================================================================
-- Mon Budget — schéma PostgreSQL / Supabase (synchronisation optionnelle)
-- ---------------------------------------------------------------------
-- L'application fonctionne sans compte et sans base de données.
-- Ce schéma permet d'ajouter plus tard une synchronisation multi-appareils.
--
-- À exécuter dans Supabase > SQL Editor, ou avec psql :
--   psql "$DATABASE_URL" -f supabase/schema.sql
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Profils budgétaires
-- ---------------------------------------------------------------------
create table if not exists public.budget_profiles (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  name            text not null check (char_length(trim(name)) between 1 and 80),
  settings        jsonb not null default '{}'::jsonb,
  percentages     jsonb not null default
                  '{"housing":50,"transport":15,"leisure":10,"savings":20,"donation":5}'::jsonb,
  savings_split   jsonb not null default '{"emergency":50,"longTerm":50}'::jsonb,
  donation_mode   text not null default 'auto' check (donation_mode in ('auto', 'manual')),
  donation_amount numeric(14, 2) not null default 0 check (donation_amount >= 0),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint budget_profiles_percentages_total check (
    coalesce((percentages ->> 'housing')::numeric, 0) +
    coalesce((percentages ->> 'transport')::numeric, 0) +
    coalesce((percentages ->> 'leisure')::numeric, 0) +
    coalesce((percentages ->> 'savings')::numeric, 0) +
    coalesce((percentages ->> 'donation')::numeric, 0) = 100
  )
);

comment on table public.budget_profiles is
  'Profils budgétaires. settings contient salaire, devise, logement, transport et charges fixes.';

-- ---------------------------------------------------------------------
-- Dépenses
-- ---------------------------------------------------------------------
create table if not exists public.expenses (
  id             uuid primary key default gen_random_uuid(),
  profile_id     uuid not null references public.budget_profiles (id) on delete cascade,
  user_id        uuid not null references auth.users (id) on delete cascade,
  expense_date   date not null default current_date,
  category       text not null check (category in ('housing', 'transport', 'leisure', 'savings', 'donation')),
  subcategory    text not null check (subcategory in (
                   'rent', 'mortgage', 'groceries', 'water', 'electricity',
                   'fuel', 'car_insurance', 'car_maintenance', 'public_transport',
                   'shopping', 'dining', 'travel', 'phone_internet', 'subscriptions',
                   'emergency_savings', 'long_term_savings', 'donations'
                 )),
  description    text not null default '' check (char_length(description) <= 240),
  amount         numeric(14, 2) not null check (amount > 0),
  payment_method text not null default 'card'
                 check (payment_method in ('cash', 'card', 'transfer', 'check', 'other')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

comment on table public.expenses is
  'Dépenses réelles. Les dépenses incompatibles avec le profil sont filtrées côté application.';

-- Cohérence catégorie / sous-catégorie
create or replace function public.check_expense_subcategory()
returns trigger
language plpgsql
as $$
begin
  if (new.category = 'housing' and new.subcategory not in ('rent', 'mortgage', 'groceries', 'water', 'electricity'))
     or (new.category = 'transport' and new.subcategory not in ('fuel', 'car_insurance', 'car_maintenance', 'public_transport'))
     or (new.category = 'leisure' and new.subcategory not in ('shopping', 'dining', 'travel', 'phone_internet', 'subscriptions'))
     or (new.category = 'savings' and new.subcategory not in ('emergency_savings', 'long_term_savings'))
     or (new.category = 'donation' and new.subcategory <> 'donations') then
    raise exception 'Sous-catégorie % incompatible avec la catégorie %', new.subcategory, new.category;
  end if;
  return new;
end;
$$;

drop trigger if exists expenses_check_subcategory on public.expenses;
create trigger expenses_check_subcategory
  before insert or update on public.expenses
  for each row execute function public.check_expense_subcategory();

-- ---------------------------------------------------------------------
-- Archives mensuelles (clôture de mois)
-- ---------------------------------------------------------------------
create table if not exists public.monthly_archives (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references public.budget_profiles (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  month       text not null check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  salary      numeric(14, 2) not null default 0,
  other_income numeric(14, 2) not null default 0,
  expenses    numeric(14, 2) not null default 0,
  savings     numeric(14, 2) not null default 0,
  remaining   numeric(14, 2) not null default 0,
  by_category jsonb not null default '{}'::jsonb,
  closed_at   timestamptz not null default now(),
  unique (profile_id, month)
);

comment on table public.monthly_archives is
  'Résumé figé d''un mois clôturé. Les dépenses d''origine restent dans public.expenses.';

-- ---------------------------------------------------------------------
-- Préférences utilisateur
-- ---------------------------------------------------------------------
create table if not exists public.user_preferences (
  user_id          uuid primary key references auth.users (id) on delete cascade,
  language         text not null default 'fr' check (language in ('fr', 'ar')),
  active_profile_id uuid references public.budget_profiles (id) on delete set null,
  selected_month   text not null default to_char(now(), 'YYYY-MM'),
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Index
-- ---------------------------------------------------------------------
create index if not exists expenses_profile_date_idx
  on public.expenses (profile_id, expense_date desc);
create index if not exists expenses_user_date_idx
  on public.expenses (user_id, expense_date desc);
create index if not exists expenses_category_idx
  on public.expenses (profile_id, category);
create index if not exists archives_profile_month_idx
  on public.monthly_archives (profile_id, month desc);
create index if not exists budget_profiles_user_idx
  on public.budget_profiles (user_id);

-- ---------------------------------------------------------------------
-- Mise à jour automatique de updated_at
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists budget_profiles_touch on public.budget_profiles;
create trigger budget_profiles_touch
  before update on public.budget_profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists expenses_touch on public.expenses;
create trigger expenses_touch
  before update on public.expenses
  for each row execute function public.touch_updated_at();

drop trigger if exists user_preferences_touch on public.user_preferences;
create trigger user_preferences_touch
  before update on public.user_preferences
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Row Level Security : chaque utilisateur ne voit que ses données
-- ---------------------------------------------------------------------
alter table public.budget_profiles enable row level security;
alter table public.expenses enable row level security;
alter table public.monthly_archives enable row level security;
alter table public.user_preferences enable row level security;

drop policy if exists "profiles_select_own" on public.budget_profiles;
create policy "profiles_select_own" on public.budget_profiles
  for select using (auth.uid() = user_id);

drop policy if exists "profiles_insert_own" on public.budget_profiles;
create policy "profiles_insert_own" on public.budget_profiles
  for insert with check (auth.uid() = user_id);

drop policy if exists "profiles_update_own" on public.budget_profiles;
create policy "profiles_update_own" on public.budget_profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "profiles_delete_own" on public.budget_profiles;
create policy "profiles_delete_own" on public.budget_profiles
  for delete using (auth.uid() = user_id);

drop policy if exists "expenses_select_own" on public.expenses;
create policy "expenses_select_own" on public.expenses
  for select using (auth.uid() = user_id);

drop policy if exists "expenses_insert_own" on public.expenses;
create policy "expenses_insert_own" on public.expenses
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.budget_profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "expenses_update_own" on public.expenses;
create policy "expenses_update_own" on public.expenses
  for update using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.budget_profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "expenses_delete_own" on public.expenses;
create policy "expenses_delete_own" on public.expenses
  for delete using (auth.uid() = user_id);

drop policy if exists "archives_select_own" on public.monthly_archives;
create policy "archives_select_own" on public.monthly_archives
  for select using (auth.uid() = user_id);

drop policy if exists "archives_insert_own" on public.monthly_archives;
create policy "archives_insert_own" on public.monthly_archives
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.budget_profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "archives_update_own" on public.monthly_archives;
create policy "archives_update_own" on public.monthly_archives
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "archives_delete_own" on public.monthly_archives;
create policy "archives_delete_own" on public.monthly_archives
  for delete using (auth.uid() = user_id);

drop policy if exists "preferences_select_own" on public.user_preferences;
create policy "preferences_select_own" on public.user_preferences
  for select using (auth.uid() = user_id);

drop policy if exists "preferences_insert_own" on public.user_preferences;
create policy "preferences_insert_own" on public.user_preferences
  for insert with check (auth.uid() = user_id);

drop policy if exists "preferences_update_own" on public.user_preferences;
create policy "preferences_update_own" on public.user_preferences
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "preferences_delete_own" on public.user_preferences;
create policy "preferences_delete_own" on public.user_preferences
  for delete using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- Vue pratique : synthèse mensuelle par catégorie
-- ---------------------------------------------------------------------
create or replace view public.monthly_category_totals
with (security_invoker = true) as
select
  e.user_id,
  e.profile_id,
  to_char(e.expense_date, 'YYYY-MM') as month,
  e.category,
  sum(e.amount)::numeric(14, 2) as actual
from public.expenses e
group by e.user_id, e.profile_id, to_char(e.expense_date, 'YYYY-MM'), e.category;

comment on view public.monthly_category_totals is
  'Total réel par profil, mois et catégorie (les règles de visibilité restent appliquées côté client).';

-- =====================================================================
-- Fin du schéma
-- =====================================================================
