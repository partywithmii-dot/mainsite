"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  createGalleryPhoto,
  updateGalleryPhoto,
  deleteGalleryPhoto,
  type EventType,
} from "@/lib/db/gallery";

async function uploadIfProvided(formData: FormData): Promise<string | null> {
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return null;

  const ext = file.name.split(".").pop() || "jpg";
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabaseAdmin()
    .storage.from("gallery-photos")
    .upload(path, file, { contentType: file.type });
  if (error) throw new Error(error.message);

  const { data } = supabaseAdmin().storage.from("gallery-photos").getPublicUrl(path);
  return data.publicUrl;
}

export async function addGalleryPhoto(formData: FormData) {
  const imageUrl = await uploadIfProvided(formData);
  if (!imageUrl) throw new Error("Selecione uma foto.");

  await createGalleryPhoto({
    image_url: imageUrl,
    event_type: String(formData.get("event_type")) as EventType,
    caption: String(formData.get("caption") ?? "") || null,
    active: formData.get("active") === "on",
    sort_order: Number(formData.get("sort_order") ?? 0),
  });
  revalidatePath("/admin/galeria");
}

export async function addGalleryPhotos(formData: FormData) {
  const files = formData.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) throw new Error("Selecione ao menos uma foto.");

  const event_type = String(formData.get("event_type")) as EventType;
  const caption = String(formData.get("caption") ?? "") || null;
  const active = formData.get("active") === "on";
  const baseSortOrder = Number(formData.get("sort_order") ?? 0);

  const uploads = await Promise.all(
    files.map(async (file, i) => {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error } = await supabaseAdmin()
        .storage.from("gallery-photos")
        .upload(path, file, { contentType: file.type });
      if (error) throw new Error(error.message);
      const { data } = supabaseAdmin().storage.from("gallery-photos").getPublicUrl(path);
      return {
        image_url: data.publicUrl,
        event_type,
        caption,
        active,
        sort_order: baseSortOrder + i,
      };
    })
  );

  await Promise.all(uploads.map((photo) => createGalleryPhoto(photo)));
  revalidatePath("/admin/galeria");
  revalidatePath("/");
}

export async function editGalleryPhoto(id: string, formData: FormData) {
  const newImageUrl = await uploadIfProvided(formData);

  await updateGalleryPhoto(id, {
    ...(newImageUrl ? { image_url: newImageUrl } : {}),
    event_type: String(formData.get("event_type")) as EventType,
    caption: String(formData.get("caption") ?? "") || null,
    active: formData.get("active") === "on",
    sort_order: Number(formData.get("sort_order") ?? 0),
  });
  revalidatePath("/admin/galeria");
}

export async function removeGalleryPhoto(id: string) {
  await deleteGalleryPhoto(id);
  revalidatePath("/admin/galeria");
}
