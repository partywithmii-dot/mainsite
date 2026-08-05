import { listRentalItems, type RentalItem } from "@/lib/db/rental-items";
import { addRentalItem, editRentalItem, removeRentalItem } from "./actions";
import styles from "./acervo.module.css";

const CATEGORIES = ["tables", "balloons", "backdrops", "decor"] as const;

export default async function AcervoPage() {
  const items = await listRentalItems();

  return (
    <div>
      <h1>Acervo</h1>

      <details className={styles.card}>
        <summary>+ Novo item</summary>
        <ItemForm action={addRentalItem} />
      </details>

      <div className={styles.list}>
        {items.map((item) => (
          <details key={item.id} className={styles.card}>
            <summary>
              {item.icon ?? "📦"} {item.name.en || item.name.pt || "(sem nome)"} — $
              {item.price} {!item.active && <span className={styles.inactive}>(inativo)</span>}
            </summary>
            <ItemForm
              action={editRentalItem.bind(null, item.id)}
              item={item}
            />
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

function ItemForm({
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
          <input
            name="price"
            type="number"
            step="0.01"
            defaultValue={item?.price}
            required
          />
        </label>
        <label>
          Ícone (emoji)
          <input name="icon" defaultValue={item?.icon ?? ""} placeholder="🎈" />
        </label>
        <label>
          Ordem
          <input name="sort_order" type="number" defaultValue={item?.sort_order ?? 0} />
        </label>
      </div>

      <label className={styles.checkbox}>
        <input name="active" type="checkbox" defaultChecked={item?.active ?? true} />
        Ativo (visível no site)
      </label>

      <button type="submit">Salvar</button>
    </form>
  );
}
