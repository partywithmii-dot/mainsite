import { listPhotoboothVideos, type PhotoboothVideo } from "@/lib/db/photobooth-videos";
import { addPhotoboothVideo, editPhotoboothVideo, removePhotoboothVideo } from "./actions";
import styles from "../galeria/galeria.module.css";

export default async function PhotoboothVideosPage() {
  const videos = await listPhotoboothVideos();

  return (
    <div>
      <h1>Vídeos do Photobooth</h1>
      <p style={{ color: "#666", fontSize: "0.85rem", marginBottom: "1rem" }}>
        Vídeos que tocam em sequência na seção Photobooth do site — quando um termina, o próximo
        começa automaticamente.
      </p>

      <details className={styles.card}>
        <summary>+ Novo vídeo</summary>
        <VideoForm action={addPhotoboothVideo} />
      </details>

      <div className={styles.grid}>
        {videos.map((video) => (
          <details key={video.id} className={styles.card}>
            <summary>
              <video src={video.video_url} className={styles.thumb} muted />
              <span>Ordem {video.sort_order} {!video.active && <em>(inativo)</em>}</span>
            </summary>
            <VideoForm action={editPhotoboothVideo.bind(null, video.id)} video={video} />
            <form action={removePhotoboothVideo.bind(null, video.id)}>
              <button type="submit" className={styles.deleteButton}>
                Excluir vídeo
              </button>
            </form>
          </details>
        ))}
        {videos.length === 0 && (
          <p className={styles.empty}>Nenhum vídeo ainda — o site mostra o visual padrão até você subir o primeiro.</p>
        )}
      </div>
    </div>
  );
}

function VideoForm({
  action,
  video,
}: {
  action: (formData: FormData) => Promise<void>;
  video?: PhotoboothVideo;
}) {
  return (
    <form action={action} className={styles.form}>
      <label>
        {video ? "Trocar vídeo (opcional)" : "Vídeo"}
        <input name="video" type="file" accept="video/*" required={!video} />
      </label>
      <label>
        Ordem
        <input name="sort_order" type="number" defaultValue={video?.sort_order ?? 0} />
      </label>
      <label className={styles.checkbox}>
        <input name="active" type="checkbox" defaultChecked={video?.active ?? true} />
        Ativo (aparece no site)
      </label>
      <button type="submit">Salvar</button>
    </form>
  );
}
