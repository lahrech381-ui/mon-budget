-- =====================================================================
-- Mon Budget — jeu de données de démonstration pour Supabase
-- ---------------------------------------------------------------------
-- Prérequis : exécuter d'abord supabase/schema.sql.
-- Ce script utilise le premier utilisateur existant dans auth.users.
-- En production, remplacez la sélection par l'UUID de votre compte :
--   v_user_id := '00000000-0000-0000-0000-000000000000'::uuid;
-- =====================================================================

do $$
declare
  v_user_id   uuid;
  v_profile   uuid;
  v_month     text := to_char(now(), 'YYYY-MM');
begin
  select id into v_user_id
  from auth.users
  order by created_at asc
  limit 1;

  if v_user_id is null then
    raise notice 'Aucun utilisateur auth.users trouvé. Créez un compte avant de lancer le seed.';
    return;
  end if;

  insert into public.budget_profiles (
    user_id, name, settings, percentages, savings_split, donation_mode, donation_amount
  ) values (
    v_user_id,
    'Salarié locataire (démo)',
    jsonb_build_object(
      'salary', 10000,
      'currency', 'MAD',
      'otherIncome', 0,
      'housingStatus', 'tenant',
      'rent', 3000,
      'mortgageStatus', 'without_mortgage',
      'mortgagePayment', 0,
      'transportStatus', 'motorized',
      'fuel', 520,
      'carInsurance', 250,
      'carMaintenance', 160,
      'publicTransport', 100
    ),
    '{"housing":50,"transport":15,"leisure":10,"savings":20,"donation":5}'::jsonb,
    '{"emergency":50,"longTerm":50}'::jsonb,
    'auto',
    0
  )
  returning id into v_profile;

  insert into public.expenses
    (profile_id, user_id, expense_date, category, subcategory, description, amount, payment_method)
  values
    (v_profile, v_user_id, (v_month || '-02')::date, 'housing',   'rent',             'Loyer appartement',          3000, 'transfer'),
    (v_profile, v_user_id, (v_month || '-05')::date, 'housing',   'groceries',        'Courses du mois',            1350, 'card'),
    (v_profile, v_user_id, (v_month || '-08')::date, 'housing',   'water',            'Facture eau',                 180, 'transfer'),
    (v_profile, v_user_id, (v_month || '-10')::date, 'housing',   'electricity',      'Facture électricité',         320, 'transfer'),
    (v_profile, v_user_id, (v_month || '-04')::date, 'transport', 'fuel',             'Carburant',                   520, 'card'),
    (v_profile, v_user_id, (v_month || '-03')::date, 'transport', 'car_insurance',    'Assurance auto',              250, 'transfer'),
    (v_profile, v_user_id, (v_month || '-15')::date, 'transport', 'car_maintenance',  'Entretien et lavage',         160, 'card'),
    (v_profile, v_user_id, (v_month || '-03')::date, 'transport', 'public_transport', 'Tramway',                     100, 'card'),
    (v_profile, v_user_id, (v_month || '-12')::date, 'leisure',   'shopping',         'Vêtements et maison',         480, 'card'),
    (v_profile, v_user_id, (v_month || '-14')::date, 'leisure',   'dining',           'Restaurants et cafés',        350, 'card'),
    (v_profile, v_user_id, (v_month || '-06')::date, 'leisure',   'phone_internet',   'Forfait mobile + fibre',      200, 'transfer'),
    (v_profile, v_user_id, (v_month || '-07')::date, 'leisure',   'subscriptions',    'Streaming et applications',   120, 'card'),
    (v_profile, v_user_id, (v_month || '-02')::date, 'savings',   'emergency_savings','Épargne de précaution',      1000, 'transfer'),
    (v_profile, v_user_id, (v_month || '-02')::date, 'savings',   'long_term_savings','Épargne long terme',          800, 'transfer'),
    (v_profile, v_user_id, (v_month || '-03')::date, 'donation',  'donations',        'Dons mensuels',               500, 'cash');

  insert into public.monthly_archives
    (profile_id, user_id, month, salary, other_income, expenses, savings, remaining, by_category)
  values (
    v_profile,
    v_user_id,
    to_char(now() - interval '1 month', 'YYYY-MM'),
    10000,
    0,
    5850,
    1800,
    2350,
    '{"housing":4850,"transport":1030,"leisure":1150,"savings":1800,"donation":500}'::jsonb
  );

  insert into public.user_preferences (user_id, language, active_profile_id, selected_month)
  values (v_user_id, 'fr', v_profile, v_month)
  on conflict (user_id) do update
    set language = excluded.language,
        active_profile_id = excluded.active_profile_id,
        selected_month = excluded.selected_month;

  raise notice 'Démo créée pour l''utilisateur % (profil %).', v_user_id, v_profile;
end;
$$;
