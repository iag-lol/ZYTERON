-- =====================================================================
-- Zyteron · Flujo de ventas del área comercial
-- =====================================================================
-- Agrega, SIN modificar tablas existentes:
--   1. commercial_quotes      Cotizaciones armadas por ejecutivos/freelancers
--                             con el catálogo oficial de Zyteron, su
--                             validación por administración, el traspaso
--                             cuando el cliente decide comprar y la
--                             validación de pagos que libera la comisión.
--   2. commercial_user_checks Verificación administrativa de identidad y
--                             de la cuenta bancaria de cada ejecutivo
--                             (requisito antes de pagar liquidaciones).
--
-- Requiere haber corrido antes:
--   supabase/commercial_users.sql
--   supabase/commercial_portal_data.sql
--   supabase/commercial_pro_upgrade.sql
--
-- Idempotente y reversible. Aplicar en Supabase → SQL Editor → Run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1 · Cotizaciones del área comercial
-- ---------------------------------------------------------------------
-- Estados:
--   draft            Borrador del ejecutivo (editable)
--   pending_review   Enviada a administración para validar precios y alcance
--   approved         Validada: existe la cotización oficial (quote_id)
--   rejected         Devuelta con observaciones (editable de nuevo)
--   client_accepted  El cliente decidió comprar → control total de Zyteron
--   paid             Pago validado en su totalidad
--   cancelled        Anulada (cliente no compró o se descartó)
create table if not exists public.commercial_quotes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.commercial_users(id) on delete cascade,
  lead_id uuid references public.commercial_leads(id) on delete set null,
  folio text,                                   -- EJ-AAAAMM-NNNN
  status text not null default 'draft',

  client_name text not null,
  client_company text,
  client_rut text,
  client_email text not null,
  client_phone text,

  items jsonb not null default '[]'::jsonb,     -- selección + líneas calculadas
  discount_pct numeric not null default 0,
  subtotal_amount bigint not null default 0,    -- neto inicial antes de descuento
  discount_amount bigint not null default 0,
  net_amount bigint not null default 0,         -- neto inicial con descuento
  iva_amount bigint not null default 0,
  total_amount bigint not null default 0,       -- neto + IVA
  monthly_net_amount bigint not null default 0, -- recurrente neto (no incluido arriba)

  notes text,                                   -- notas del ejecutivo
  admin_notes text,                             -- observación de administración
  quote_id text,                                -- id en la tabla "Quote" oficial
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by text,
  accepted_at timestamptz,
  paid_net_amount bigint not null default 0,    -- neto ya validado como pagado
  paid_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists commercial_quotes_owner_idx on public.commercial_quotes (owner_id, created_at desc);
create index if not exists commercial_quotes_status_idx on public.commercial_quotes (status, updated_at desc);
create index if not exists commercial_quotes_lead_idx on public.commercial_quotes (lead_id);
create unique index if not exists commercial_quotes_folio_uidx on public.commercial_quotes (folio) where folio is not null;

drop trigger if exists commercial_quotes_touch on public.commercial_quotes;
create trigger commercial_quotes_touch
  before update on public.commercial_quotes
  for each row execute function public.commercial_touch_updated_at();

-- ---------------------------------------------------------------------
-- 2 · Verificaciones administrativas del ejecutivo
-- ---------------------------------------------------------------------
create table if not exists public.commercial_user_checks (
  owner_id uuid primary key references public.commercial_users(id) on delete cascade,
  identity_verified_at timestamptz,
  identity_verified_by text,
  identity_note text,
  bank_verified_at timestamptz,
  bank_verified_by text,
  bank_note text,
  updated_at timestamptz not null default now()
);

drop trigger if exists commercial_user_checks_touch on public.commercial_user_checks;
create trigger commercial_user_checks_touch
  before update on public.commercial_user_checks
  for each row execute function public.commercial_touch_updated_at();

-- ---------------------------------------------------------------------
-- 3 · RLS: los datos solo se leen desde el backend (service role)
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['commercial_quotes','commercial_user_checks'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- =====================================================================
-- REVERSIBLE:
-- drop table if exists public.commercial_user_checks cascade;
-- drop table if exists public.commercial_quotes cascade;
-- =====================================================================
