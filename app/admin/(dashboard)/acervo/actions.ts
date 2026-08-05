"use server";

import { revalidatePath } from "next/cache";
import {
  createRentalItem,
  updateRentalItem,
  deleteRentalItem,
  type RentalCategory,
} from "@/lib/db/rental-items";

function itemFromForm(formData: FormData) {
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
    photo_url: null,
    active: formData.get("active") === "on",
    sort_order: Number(formData.get("sort_order") ?? 0),
  };
}

export async function addRentalItem(formData: FormData) {
  await createRentalItem(itemFromForm(formData));
  revalidatePath("/admin/acervo");
}

export async function editRentalItem(id: string, formData: FormData) {
  await updateRentalItem(id, itemFromForm(formData));
  revalidatePath("/admin/acervo");
}

export async function removeRentalItem(id: string) {
  await deleteRentalItem(id);
  revalidatePath("/admin/acervo");
}
