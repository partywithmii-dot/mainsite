import { listRentalItems } from "@/lib/db/rental-items";
import { addRentalItem, editRentalItem, removeRentalItem } from "./actions";
import ItemForm from "./ItemForm";
import styles from "./acervo.module.css";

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
              action={editRentalItem.bind(null, item.id, item.photo_url)}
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
