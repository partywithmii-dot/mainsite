"use server";

import { revalidatePath } from "next/cache";
import { createPhotoboothPackage, updatePhotoboothPackage } from "@/lib/db/photobooth";

function featuresFromForm(formData: FormData) {
  const en = String(formData.get("features_en") ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  const pt = String(formData.get("features_pt") ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  const es = String(formData.get("features_es") ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  const len = Math.max(en.length, pt.length, es.length);
  const features = [];
  for (let i = 0; i < len; i++) {
    features.push({ en: en[i] ?? "", pt: pt[i] ?? "", es: es[i] ?? "" });
  }
  return features;
}

export async function savePhotoboothPackage(id: string, formData: FormData) {
  await updatePhotoboothPackage(id, {
    name: String(formData.get("name")),
    price: Number(formData.get("price") ?? 0),
    features: featuresFromForm(formData),
    active: formData.get("active") === "on",
  });
  revalidatePath("/admin/photobooth");
}

export async function addPhotoboothPackage(formData: FormData) {
  await createPhotoboothPackage({
    name: String(formData.get("name")),
    price: Number(formData.get("price") ?? 0),
    features: featuresFromForm(formData),
    active: formData.get("active") === "on",
    sort_order: 0,
  });
  revalidatePath("/admin/photobooth");
}
