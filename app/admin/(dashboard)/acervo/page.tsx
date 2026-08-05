import { listRentalItems } from "@/lib/db/rental-items";
import { addRentalItem } from "./actions";
import ItemForm from "./ItemForm";
import AcervoList from "./AcervoList";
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

      <AcervoList items={items} />
    </div>
  );
}
