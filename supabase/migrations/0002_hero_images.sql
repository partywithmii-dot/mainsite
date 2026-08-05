-- Fotos do slideshow do Hero (ao lado da frase "Your vision...")
create table if not exists hero_images (
  id          uuid primary key default gen_random_uuid(),
  image_url   text not null,
  active      boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

alter table hero_images enable row level security;
