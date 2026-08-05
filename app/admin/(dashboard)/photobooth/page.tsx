import { listPhotoboothPackages, type PhotoboothPackage } from "@/lib/db/photobooth";
import { savePhotoboothPackage, addPhotoboothPackage } from "./actions";
import styles from "./photobooth.module.css";

export default async function PhotoboothPage() {
  const packages = await listPhotoboothPackages();

  return (
    <div>
      <h1>Photobooth</h1>

      <div className={styles.list}>
        {packages.map((pkg) => (
          <section key={pkg.id} className={styles.card}>
            <h2>{pkg.name}</h2>
            <PackageForm action={savePhotoboothPackage.bind(null, pkg.id)} pkg={pkg} />
          </section>
        ))}
      </div>

      {packages.length < 2 && (
        <details className={styles.card}>
          <summary>+ Novo pacote (Deluxe/Premium)</summary>
          <PackageForm action={addPhotoboothPackage} />
        </details>
      )}
    </div>
  );
}

function PackageForm({
  action,
  pkg,
}: {
  action: (formData: FormData) => Promise<void>;
  pkg?: PhotoboothPackage;
}) {
  const toLines = (locale: "en" | "pt" | "es") =>
    (pkg?.features ?? []).map((f) => f[locale]).join("\n");

  return (
    <form action={action} className={styles.form}>
      <label>
        Nome
        <input name="name" defaultValue={pkg?.name} placeholder="Deluxe" required />
      </label>
      <label>
        Preço (USD)
        <input name="price" type="number" step="0.01" defaultValue={pkg?.price} required />
      </label>
      <div className={styles.row3}>
        <label>
          Itens inclusos (EN) — 1 por linha
          <textarea name="features_en" defaultValue={toLines("en")} rows={5} />
        </label>
        <label>
          Itens inclusos (PT) — 1 por linha
          <textarea name="features_pt" defaultValue={toLines("pt")} rows={5} />
        </label>
        <label>
          Itens inclusos (ES) — 1 por linha
          <textarea name="features_es" defaultValue={toLines("es")} rows={5} />
        </label>
      </div>
      <label className={styles.checkbox}>
        <input name="active" type="checkbox" defaultChecked={pkg?.active ?? true} />
        Ativo (visível no site)
      </label>
      <button type="submit">Salvar</button>
    </form>
  );
}
