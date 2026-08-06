-- Guarda a versão com fundo removido separada da foto original: a foto normal
-- (com fundo) aparece em Rentals, a versão transparente só no Design Studio.
alter table rental_items add column if not exists photo_url_transparent text;
