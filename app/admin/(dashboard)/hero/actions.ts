"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createHeroImage, updateHeroImage, deleteHeroImage } from "@/lib/db/hero-images";

async function uploadIfProvided(formData: FormData): Promise<string | null> {
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return null;

  const ext = file.name.split(".").pop() || "jpg";
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabaseAdmin()
    .storage.from("hero-images")
    .upload(path, file, { contentType: file.type });
  if (error) throw new Error(error.message);

  const { data } = supabaseAdmin().storage.from("hero-images").getPublicUrl(path);
  return data.publicUrl;
}

export async function addHeroImage(formData: FormData) {
  const imageUrl = await uploadIfProvided(formData);
  if (!imageUrl) throw new Error("Selecione uma foto.");

  await createHeroImage({
    image_url: imageUrl,
    active: formData.get("active") === "on",
    sort_order: Number(formData.get("sort_order") ?? 0),
  });
  revalidatePath("/admin/hero");
  revalidatePath("/");
}

export async function editHeroImage(id: string, formData: FormData) {
  const newImageUrl = await uploadIfProvided(formData);
  await updateHeroImage(id, {
    ...(newImageUrl ? { image_url: newImageUrl } : {}),
    active: formData.get("active") === "on",
    sort_order: Number(formData.get("sort_order") ?? 0),
  });
  revalidatePath("/admin/hero");
  revalidatePath("/");
}

export async function removeHeroImage(id: string) {
  await deleteHeroImage(id);
  revalidatePath("/admin/hero");
  revalidatePath("/");
}
