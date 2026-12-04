-- Koulni — schéma Supabase (à exécuter dans Supabase > SQL Editor > New query)
-- Chaque collection de l'ancien fichier koulni_db.json devient une table :
--   id (clé), data (le document JSON complet), updated_at.
-- Le serveur Express est le SEUL à lire/écrire ces tables (avec la clé secrète).

create table if not exists public.users          (id text primary key, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.categories     (id text primary key, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.restaurants    (id text primary key, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.menu_items     (id text primary key, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.orders         (id text primary key, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.payouts        (id text primary key, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.support_tickets(id text primary key, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.notifications  (id text primary key, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.sessions       (id text primary key, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.settings       (id text primary key, data jsonb not null, updated_at timestamptz not null default now());

-- Index utiles
create index if not exists orders_status_idx on public.orders ((data->>'status'));
create index if not exists orders_customer_idx on public.orders ((data->>'customerId'));
create index if not exists users_phone_idx on public.users ((data->>'phone'));

-- SÉCURITÉ : RLS activé et AUCUNE policy => la clé publique (anon / sb_publishable_...)
-- ne peut rien lire ni écrire. Les mots de passe hachés et les sessions restent privés.
-- Le serveur utilise la clé secrète (service role), qui ignore la RLS.
alter table public.users           enable row level security;
alter table public.categories      enable row level security;
alter table public.restaurants     enable row level security;
alter table public.menu_items      enable row level security;
alter table public.orders          enable row level security;
alter table public.payouts         enable row level security;
alter table public.support_tickets enable row level security;
alter table public.notifications   enable row level security;
alter table public.sessions        enable row level security;
alter table public.settings        enable row level security;
