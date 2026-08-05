"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  createPhotoboothVideo,
  updatePhotoboothVideo,
  deletePhotoboothVideo,
} from "@/lib/db/photobooth-videos";

async function uploadIfProvided(formData: FormData): Promise<string | null> {
  const file = formData.get("video");
  if (!(file instanceof File) || file.size === 0) return null;

  const ext = file.name.split(".").pop() || "mp4";
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabaseAdmin()
    .storage.from("photobooth-videos")
    .upload(path, file, { contentType: file.type });
  if (error) throw new Error(error.message);

  const { data } = supabaseAdmin().storage.from("photobooth-videos").getPublicUrl(path);
  return data.publicUrl;
}

export async function addPhotoboothVideo(formData: FormData) {
  const videoUrl = await uploadIfProvided(formData);
  if (!videoUrl) throw new Error("Selecione um vídeo.");

  await createPhotoboothVideo({
    video_url: videoUrl,
    active: formData.get("active") === "on",
    sort_order: Number(formData.get("sort_order") ?? 0),
  });
  revalidatePath("/admin/photobooth-videos");
  revalidatePath("/");
}

export async function editPhotoboothVideo(id: string, formData: FormData) {
  const newVideoUrl = await uploadIfProvided(formData);
  await updatePhotoboothVideo(id, {
    ...(newVideoUrl ? { video_url: newVideoUrl } : {}),
    active: formData.get("active") === "on",
    sort_order: Number(formData.get("sort_order") ?? 0),
  });
  revalidatePath("/admin/photobooth-videos");
  revalidatePath("/");
}

export async function removePhotoboothVideo(id: string) {
  await deletePhotoboothVideo(id);
  revalidatePath("/admin/photobooth-videos");
  revalidatePath("/");
}
