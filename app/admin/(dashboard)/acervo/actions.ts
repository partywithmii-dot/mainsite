"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  createRentalItem,
  updateRentalItem,
  deleteRentalItem,
  type RentalCategory,
} from "@/lib/db/rental-items";

async function uploadIfProvided(formData: FormData, field: string): Promise<string | null> {
  const file = formData.get(field);
  if (!(file instanceof File) || file.size === 0) return null;

  const ext = file.name.split(".").pop() || "png";
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabaseAdmin()
    .storage.from("rental-items")
    .upload(path, file, { contentType: file.type });
  if (error) throw new Error(error.message);

  const { data } = supabaseAdmin().storage.from("rental-items").getPublicUrl(path);
  return data.publicUrl;
}

async function itemFromForm(
  formData: FormData,
  existing?: { photo_url: string | null; photo_url_transparent: string | null }
) {
  const newPhotoUrl = await uploadIfProvided(formData, "photo");
  return {
    category: String(formData.get("category")) as RentalCategory,
    name: {
      en: String(formData.get("name_en") ?? ""),
      pt: String(formData.get("name_pt") ?? ""),
      es: String(formData.get("name_es") ?? ""),
    },
    description: {
      en: String(formData.get("description_en") ?? ""),
      pt: String(formData.get("description_pt") ?? ""),
      es: String(formData.get("description_es") ?? ""),
    },
    price: Number(formData.get("price") ?? 0),
    icon: String(formData.get("icon") ?? "") || null,
    photo_url: newPhotoUrl ?? existing?.photo_url ?? null,
    // A new plain photo makes any previously-generated transparent version
    // stale (it was cut from the old photo) — clear it so Design Studio
    // falls back to the new plain photo until she regenerates it.
    photo_url_transparent: newPhotoUrl ? null : existing?.photo_url_transparent ?? null,
    active: formData.get("active") === "on",
    sort_order: Number(formData.get("sort_order") ?? 0),
  };
}

export async function addRentalItem(formData: FormData) {
  await createRentalItem(await itemFromForm(formData));
  revalidatePath("/admin/acervo");
  revalidatePath("/");
}

export async function editRentalItem(
  id: string,
  existing: { photo_url: string | null; photo_url_transparent: string | null },
  formData: FormData
) {
  await updateRentalItem(id, await itemFromForm(formData, existing));
  revalidatePath("/admin/acervo");
  revalidatePath("/");
}

export async function removeRentalItem(id: string) {
  await deleteRentalItem(id);
  revalidatePath("/admin/acervo");
  revalidatePath("/");
}

export async function removeRentalItems(ids: string[]) {
  await Promise.all(ids.map((id) => deleteRentalItem(id)));
  revalidatePath("/admin/acervo");
  revalidatePath("/");
}

export async function setTransparentPhoto(id: string, formData: FormData) {
  const url = await uploadIfProvided(formData, "transparent_photo");
  if (!url) throw new Error("Nenhuma imagem processada recebida.");
  await updateRentalItem(id, { photo_url_transparent: url });
  revalidatePath("/admin/acervo");
  revalidatePath("/");
}

export async function clearTransparentPhoto(id: string) {
  await updateRentalItem(id, { photo_url_transparent: null });
  revalidatePath("/admin/acervo");
  revalidatePath("/");
}
