-- Vídeos do Photobooth em rotação (toca um, quando termina entra o próximo)
create table if not exists photobooth_videos (
  id          uuid primary key default gen_random_uuid(),
  video_url   text not null,
  active      boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

alter table photobooth_videos enable row level security;
