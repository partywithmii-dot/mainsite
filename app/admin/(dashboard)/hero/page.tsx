import Image from "next/image";
import { listHeroImages, type HeroImage } from "@/lib/db/hero-images";
import { addHeroImage, editHeroImage, removeHeroImage } from "./actions";
import styles from "../galeria/galeria.module.css";

export default async function HeroPage() {
  const images = await listHeroImages();

  return (
    <div>
      <h1>Hero</h1>
      <p style={{ color: "#666", fontSize: "0.85rem", marginBottom: "1rem" }}>
        Fotos que aparecem em rotação (slideshow) ao lado da frase de abertura do site.
      </p>

      <details className={styles.card}>
        <summary>+ Nova foto</summary>
        <PhotoForm action={addHeroImage} />
      </details>

      <div className={styles.grid}>
        {images.map((photo) => (
          <details key={photo.id} className={styles.card}>
            <summary>
              <Image
                src={photo.image_url}
                alt=""
                width={160}
                height={100}
                className={styles.thumb}
                unoptimized
              />
              <span>Ordem {photo.sort_order} {!photo.active && <em>(inativa)</em>}</span>
            </summary>
            <PhotoForm action={editHeroImage.bind(null, photo.id)} photo={photo} />
            <form action={removeHeroImage.bind(null, photo.id)}>
              <button type="submit" className={styles.deleteButton}>
                Excluir foto
              </button>
            </form>
          </details>
        ))}
        {images.length === 0 && (
          <p className={styles.empty}>Nenhuma foto ainda — o site mostra o visual padrão até você subir a primeira.</p>
        )}
      </div>
    </div>
  );
}

function PhotoForm({
  action,
  photo,
}: {
  action: (formData: FormData) => Promise<void>;
  photo?: HeroImage;
}) {
  return (
    <form action={action} className={styles.form}>
      <label>
        {photo ? "Trocar foto (opcional)" : "Foto"}
        <input name="photo" type="file" accept="image/*" required={!photo} />
      </label>
      <label>
        Ordem
        <input name="sort_order" type="number" defaultValue={photo?.sort_order ?? 0} />
      </label>
      <label className={styles.checkbox}>
        <input name="active" type="checkbox" defaultChecked={photo?.active ?? true} />
        Ativa (aparece no slideshow)
      </label>
      <button type="submit">Salvar</button>
    </form>
  );
}
