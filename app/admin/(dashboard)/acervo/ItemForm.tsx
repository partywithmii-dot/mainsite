"use client";

import { useRef, useState } from "react";
import type { RentalItem } from "@/lib/db/rental-items";
import styles from "./acervo.module.css";

const CATEGORIES = ["tables", "balloons", "backdrops", "decor", "rentals"] as const;

const MAX_DIMENSION = 1000;
const BG_REMOVAL_TIMEOUT_MS = 30000;

async function downscale(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  if (scale === 1) return file;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  const blob: Blob | null = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.9)
  );
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); }
    );
  });
}

export default function ItemForm({
  action,
  item,
}: {
  action: (formData: FormData) => Promise<void>;
  item?: RentalItem;
}) {
  const transparentInputRef = useRef<HTMLInputElement>(null);
  const [bgStatus, setBgStatus] = useState<"idle" | "processing" | "done" | "timeout" | "error">("idle");
  const [bgProgress, setBgProgress] = useState(0);

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const original = e.target.files?.[0];
    if (transparentInputRef.current) transparentInputRef.current.value = "";
    if (!original) {
      setBgStatus("idle");
      return;
    }
    setBgStatus("processing");
    setBgProgress(0);

    const small = await downscale(original);

    try {
      const { removeBackground } = await import("@imgly/background-removal");
      const blob = await withTimeout(
        removeBackground(small, {
          model: "isnet_quint8",
          progress: (_key, current, total) => {
            if (total > 0) setBgProgress(Math.round((current / total) * 100));
          },
        }),
        BG_REMOVAL_TIMEOUT_MS
      );
      const processed = new File(
        [blob],
        small.name.replace(/\.[^.]+$/, "") + ".png",
        { type: "image/png" }
      );
      const dt = new DataTransfer();
      dt.items.add(processed);
      if (transparentInputRef.current) transparentInputRef.current.files = dt.files;
      setBgStatus("done");
    } catch (err) {
      // Timeout or any processing failure: the plain photo above still
      // saves normally, she just won't get a transparent Design Studio
      // version from this upload (can retry later by re-uploading).
      setBgStatus(err instanceof Error && err.message === "timeout" ? "timeout" : "error");
    }
  }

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
        <input name="photo" type="file" accept="image/*" onChange={handlePhotoChange} />
      </label>
      <input ref={transparentInputRef} name="photo_transparent" type="file" style={{ display: "none" }} />
      {bgStatus === "processing" && (
        <p className={styles.bgStatus}>Preparando versão transparente pro Design Studio… {bgProgress}%</p>
      )}
      {bgStatus === "done" && (
        <p className={styles.bgStatus}>Versão transparente pronta pro Design Studio ✓ (a foto normal continua com fundo, é só pra Rentals)</p>
      )}
      {bgStatus === "timeout" && (
        <p className={styles.bgStatus}>
          Demorou demais pra preparar a versão transparente — a foto normal foi salva mesmo
          assim. Pode editar o item e subir a foto de novo depois pra tentar a versão
          transparente outra vez.
        </p>
      )}
      {bgStatus === "error" && (
        <p className={styles.bgStatus}>
          Não consegui preparar a versão transparente — a foto normal foi salva mesmo assim.
        </p>
      )}
      {item?.photo_url_transparent && bgStatus === "idle" && (
        <p className={styles.bgStatus}>Já tem versão transparente salva pro Design Studio ✓</p>
      )}

      <label className={styles.checkbox}>
        <input name="active" type="checkbox" defaultChecked={item?.active ?? true} />
        Ativo (visível no site)
      </label>

      <button type="submit" disabled={bgStatus === "processing"}>
        {bgStatus === "processing" ? "Processando foto…" : "Salvar"}
      </button>
    </form>
  );
}
