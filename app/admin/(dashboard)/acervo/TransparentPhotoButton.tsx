"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setTransparentPhoto, clearTransparentPhoto } from "./actions";
import styles from "./acervo.module.css";

const MAX_DIMENSION = 900;
const TIMEOUT_MS = 30000;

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
  const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) return file;
  return new File([blob], "resized.jpg", { type: "image/jpeg" });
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

export default function TransparentPhotoButton({
  itemId,
  photoUrl,
  hasTransparent,
}: {
  itemId: string;
  photoUrl: string;
  hasTransparent: boolean;
}) {
  const [status, setStatus] = useState<"idle" | "processing" | "done" | "timeout" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const router = useRouter();

  async function generate() {
    setStatus("processing");
    setProgress(0);
    try {
      const resp = await fetch(photoUrl);
      const blob = await resp.blob();
      const original = new File([blob], "photo.jpg", { type: blob.type || "image/jpeg" });
      const small = await downscale(original);

      const { removeBackground } = await import("@imgly/background-removal");
      const result = await withTimeout(
        removeBackground(small, {
          model: "isnet_quint8",
          progress: (_key, current, total) => {
            if (total > 0) setProgress(Math.round((current / total) * 100));
          },
        }),
        TIMEOUT_MS
      );

      const formData = new FormData();
      formData.set("transparent_photo", new File([result], "transparent.png", { type: "image/png" }));
      await setTransparentPhoto(itemId, formData);
      setStatus("done");
      router.refresh();
    } catch (err) {
      setStatus(err instanceof Error && err.message === "timeout" ? "timeout" : "error");
    }
  }

  async function clear() {
    await clearTransparentPhoto(itemId);
    router.refresh();
  }

  return (
    <div className={styles.transparentBlock}>
      <button
        type="button"
        className={styles.transparentBtn}
        onClick={generate}
        disabled={status === "processing"}
      >
        {status === "processing"
          ? `Processando… ${progress}%`
          : hasTransparent
            ? "Gerar de novo"
            : "Gerar versão transparente (Design Studio)"}
      </button>
      {hasTransparent && status !== "processing" && (
        <button type="button" className={styles.transparentBtnGhost} onClick={clear}>
          Remover versão transparente
        </button>
      )}
      {hasTransparent && status === "idle" && (
        <span className={styles.bgStatus}>✓ tem versão transparente</span>
      )}
      {status === "done" && <span className={styles.bgStatus}>Pronto ✓</span>}
      {status === "timeout" && (
        <span className={styles.bgStatus}>Demorou demais, tenta de novo quando quiser.</span>
      )}
      {status === "error" && <span className={styles.bgStatus}>Não consegui — tenta de novo.</span>}
    </div>
  );
}
