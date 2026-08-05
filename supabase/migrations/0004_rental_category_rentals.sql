-- Adiciona a categoria "rentals" ao Acervo (mantém "tables" como slug interno,
-- só o rótulo mudou pra "Decor Tables" no app).
alter table rental_items drop constraint if exists rental_items_category_check;
alter table rental_items add constraint rental_items_category_check
  check (category in ('tables', 'balloons', 'backdrops', 'decor', 'rentals'));
