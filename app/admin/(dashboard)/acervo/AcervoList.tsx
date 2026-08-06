"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { RentalItem } from "@/lib/db/rental-items";
import { editRentalItem, removeRentalItem, removeRentalItems } from "./actions";
import ItemForm from "./ItemForm";
import TransparentPhotoButton from "./TransparentPhotoButton";
import styles from "./acervo.module.css";

export default function AcervoList({ items }: { items: RentalItem[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected((prev) => (prev.size === items.length ? new Set() : new Set(items.map((i) => i.id))));
  }

  function deleteSelected() {
    if (selected.size === 0) return;
    if (!confirm(`Excluir ${selected.size} ite${selected.size > 1 ? "ns" : "m"} selecionado${selected.size > 1 ? "s" : ""}? Essa ação não pode ser desfeita.`)) {
      return;
    }
    startTransition(async () => {
      await removeRentalItems(Array.from(selected));
      setSelected(new Set());
      router.refresh();
    });
  }

  return (
    <div>
      <div className={styles.bulkBar}>
        <label className={styles.bulkCheckbox}>
          <input
            type="checkbox"
            checked={items.length > 0 && selected.size === items.length}
            onChange={toggleAll}
          />
          Selecionar todos
        </label>
        <button
          type="button"
          className={styles.deleteButton}
          disabled={selected.size === 0 || pending}
          onClick={deleteSelected}
        >
          {pending ? "Excluindo…" : `Excluir selecionados (${selected.size})`}
        </button>
      </div>

      <div className={styles.list}>
        {items.map((item) => (
          <details key={item.id} className={styles.card}>
            <summary className={styles.summaryRow}>
              <input
                type="checkbox"
                onClick={(e) => e.stopPropagation()}
                onChange={() => toggle(item.id)}
                checked={selected.has(item.id)}
              />
              <span>
                {item.icon ?? "📦"} {item.name.en || item.name.pt || "(sem nome)"} — $
                {item.price} {!item.active && <span className={styles.inactive}>(inativo)</span>}
              </span>
            </summary>
            <ItemForm
              action={editRentalItem.bind(null, item.id, {
                photo_url: item.photo_url,
                photo_url_transparent: item.photo_url_transparent,
              })}
              item={item}
            />
            {item.photo_url && (
              <TransparentPhotoButton
                itemId={item.id}
                photoUrl={item.photo_url}
                hasTransparent={!!item.photo_url_transparent}
              />
            )}
            <form action={removeRentalItem.bind(null, item.id)}>
              <button type="submit" className={styles.deleteButton}>
                Excluir item
              </button>
            </form>
          </details>
        ))}
        {items.length === 0 && <p className={styles.empty}>Nenhum item cadastrado ainda.</p>}
      </div>
    </div>
  );
}
