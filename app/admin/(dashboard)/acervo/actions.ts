"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  createRentalItem,
  updateRentalItem,
  deleteRentalItem,
  type RentalCategory,
} from "@/lib/db/rental-items";

async function uploadIfProvided(formData: FormData): Promise<string | null> {
  const file = formData.get("photo");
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

async function itemFromForm(formData: FormData, existingPhotoUrl?: string | null) {
  const newPhotoUrl = await uploadIfProvided(formData);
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
    photo_url: newPhotoUrl ?? existingPhotoUrl ?? null,
    active: formData.get("active") === "on",
    sort_order: Number(formData.get("sort_order") ?? 0),
  };
}

export async function addRentalItem(formData: FormData) {
  await createRentalItem(await itemFromForm(formData));
  revalidatePath("/admin/acervo");
  revalidatePath("/");
}

export async function editRentalItem(id: string, existingPhotoUrl: string | null, formData: FormData) {
  await updateRentalItem(id, await itemFromForm(formData, existingPhotoUrl));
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
