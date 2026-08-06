"use client";

import type { RentalItem } from "@/lib/db/rental-items";
import styles from "./acervo.module.css";

const CATEGORIES = ["tables", "balloons", "backdrops", "decor", "rentals"] as const;

export default function ItemForm({
  action,
  item,
}: {
  action: (formData: FormData) => Promise<void>;
  item?: RentalItem;
}) {
  return (
    <form action={action} className={styles.form}>
      <label>
        Categoria
        <select name="category" defaultValue={item?.category ?? "decor"}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>

      <div className={styles.row3}>
        <label>
          Nome (EN)
          <input name="name_en" defaultValue={item?.name.en} required />
        </label>
        <label>
          Nome (PT)
          <input name="name_pt" defaultValue={item?.name.pt} />
        </label>
        <label>
          Nome (ES)
          <input name="name_es" defaultValue={item?.name.es} />
        </label>
      </div>

      <div className={styles.row3}>
        <label>
          Descrição (EN)
          <textarea name="description_en" defaultValue={item?.description.en} rows={2} />
        </label>
        <label>
          Descrição (PT)
          <textarea name="description_pt" defaultValue={item?.description.pt} rows={2} />
        </label>
        <label>
          Descrição (ES)
          <textarea name="description_es" defaultValue={item?.description.es} rows={2} />
        </label>
      </div>

      <div className={styles.row3}>
        <label>
          Preço (USD)
          <input name="price" type="number" step="0.01" defaultValue={item?.price} required />
        </label>
        <label>
          Ícone (emoji, usado se não tiver foto)
          <input name="icon" defaultValue={item?.icon ?? ""} placeholder="🎈" />
        </label>
        <label>
          Ordem
          <input name="sort_order" type="number" defaultValue={item?.sort_order ?? 0} />
        </label>
      </div>

      <label>
        {item?.photo_url ? "Trocar foto (opcional)" : "Foto"}
        <input name="photo" type="file" accept="image/*" />
      </label>

      <label className={styles.checkbox}>
        <input name="active" type="checkbox" defaultChecked={item?.active ?? true} />
        Ativo (visível no site)
      </label>

      <button type="submit">Salvar</button>
    </form>
  );
}
