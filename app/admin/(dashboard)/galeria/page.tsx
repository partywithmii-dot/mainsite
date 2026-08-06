import Image from "next/image";
import { listGalleryPhotos, type GalleryPhoto } from "@/lib/db/gallery";
import { addGalleryPhotos, editGalleryPhoto, removeGalleryPhoto } from "./actions";
import styles from "./galeria.module.css";

const EVENT_TYPES = [
  "wedding",
  "birthday",
  "sweet16",
  "babyshower",
  "baptism",
  "other",
] as const;

export default async function GaleriaPage() {
  const photos = await listGalleryPhotos();

  return (
    <div>
      <h1>Galeria</h1>

      <details className={styles.card}>
        <summary>+ Novas fotos (pode selecionar várias de uma vez)</summary>
        <NewPhotosForm />
      </details>

      <div className={styles.grid}>
        {photos.map((photo) => (
          <details key={photo.id} className={styles.card}>
            <summary>
              <Image
                src={photo.image_url}
                alt={photo.caption ?? ""}
                width={160}
                height={100}
                className={styles.thumb}
                unoptimized
              />
              <span>
                {photo.event_type} {!photo.active && <em>(inativa)</em>}
              </span>
            </summary>
            <PhotoForm action={editGalleryPhoto.bind(null, photo.id)} photo={photo} />
            <form action={removeGalleryPhoto.bind(null, photo.id)}>
              <button type="submit" className={styles.deleteButton}>
                Excluir foto
              </button>
            </form>
          </details>
        ))}
        {photos.length === 0 && <p className={styles.empty}>Nenhuma foto ainda.</p>}
      </div>
    </div>
  );
}

function NewPhotosForm() {
  return (
    <form action={addGalleryPhotos} className={styles.form}>
      <label>
        Fotos (segure Ctrl/Cmd pra selecionar várias)
        <input name="photos" type="file" accept="image/*" multiple required />
      </label>
      <label>
        Tipo de evento (aplica a todas as fotos selecionadas)
        <select name="event_type" defaultValue="other">
          {EVENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <label>
        Legenda (aplica a todas — pode editar cada uma depois)
        <input name="caption" />
      </label>
      <label>
        Ordem inicial
        <input name="sort_order" type="number" defaultValue={0} />
      </label>
      <label className={styles.checkbox}>
        <input name="active" type="checkbox" defaultChecked />
        Ativas (visíveis no site)
      </label>
      <button type="submit">Enviar fotos</button>
    </form>
  );
}

function PhotoForm({
  action,
  photo,
}: {
  action: (formData: FormData) => Promise<void>;
  photo?: GalleryPhoto;
}) {
  return (
    <form action={action} className={styles.form}>
      <label>
        {photo ? "Trocar foto (opcional)" : "Foto"}
        <input name="photo" type="file" accept="image/*" required={!photo} />
      </label>
      <label>
        Tipo de evento
        <select name="event_type" defaultValue={photo?.event_type ?? "other"}>
          {EVENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <label>
        Legenda
        <input name="caption" defaultValue={photo?.caption ?? ""} />
      </label>
      <label>
        Ordem
        <input name="sort_order" type="number" defaultValue={photo?.sort_order ?? 0} />
      </label>
      <label className={styles.checkbox}>
        <input name="active" type="checkbox" defaultChecked={photo?.active ?? true} />
        Ativa (visível no site)
      </label>
      <button type="submit">Salvar</button>
    </form>
  );
}
