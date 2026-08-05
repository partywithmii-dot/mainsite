-- Party with Mi — schema inicial
-- Rodar no SQL Editor do Supabase (ou via `supabase db push` quando o CLI estiver conectado).

create extension if not exists "pgcrypto";

-- ---------- rental_items ----------
create table if not exists rental_items (
  id          uuid primary key default gen_random_uuid(),
  category    text not null check (category in ('tables', 'balloons', 'backdrops', 'decor')),
  name        jsonb not null,        -- {"en": "...", "pt": "...", "es": "..."}
  description jsonb not null,        -- mesmo formato
  price       numeric(10,2) not null,
  icon        text,                  -- emoji/ícone, usado enquanto não há foto real
  photo_url   text,                  -- Supabase Storage, nullable até ela subir fotos reais
  active      boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- gallery_photos ----------
create table if not exists gallery_photos (
  id          uuid primary key default gen_random_uuid(),
  image_url   text not null,
  event_type  text not null check (event_type in ('wedding', 'birthday', 'sweet16', 'babyshower', 'baptism', 'other')),
  caption     text,
  active      boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

-- ---------- photobooth_packages ----------
create table if not exists photobooth_packages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,         -- 'Deluxe' | 'Premium'
  price       numeric(10,2) not null,
  features    jsonb not null,        -- array de {"en":"...","pt":"...","es":"..."}
  active      boolean not null default true,
  sort_order  integer not null default 0
);

-- ---------- orders (inbox unificado de "Pedidos") ----------
create table if not exists orders (
  id                    uuid primary key default gen_random_uuid(),
  type                  text not null check (type in ('rental_checkout', 'design_studio_quote', 'photobooth_booking', 'full_setup_request')),
  status                text not null default 'new' check (status in ('new', 'quoted', 'confirmed', 'declined', 'completed')),
  customer_name         text not null,
  customer_email        text not null,
  customer_phone        text,
  customer_address      text,        -- só rental_checkout
  event_date            date,
  event_location        text,
  event_time            text,
  setup_available_time  text,        -- photobooth_booking + full_setup_request
  items                 jsonb,       -- snapshot: [{item_id, name, qty, price}]
  subtotal              numeric(10,2),
  total                 numeric(10,2),
  package_id            uuid references photobooth_packages(id) on delete set null,
  package_name          text,        -- snapshot, sobrevive mesmo se o pacote for editado/removido depois
  locale                text not null default 'en' check (locale in ('en', 'pt', 'es')),
  admin_notes           text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index if not exists orders_status_idx on orders (status);
create index if not exists orders_type_idx on orders (type);
create index if not exists orders_created_at_idx on orders (created_at desc);

-- ---------- trigger: updated_at automático ----------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger rental_items_updated_at before update on rental_items
  for each row execute function set_updated_at();

create trigger orders_updated_at before update on orders
  for each row execute function set_updated_at();

-- ---------- RLS: deny-all por padrão (defesa em profundidade) ----------
-- Todo acesso real acontece no servidor via service_role key, que ignora RLS.
-- Isso só protege contra qualquer uso acidental de uma chave pública/anon no futuro.
alter table rental_items enable row level security;
alter table gallery_photos enable row level security;
alter table photobooth_packages enable row level security;
alter table orders enable row level security;
