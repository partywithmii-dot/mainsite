import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type Locale = "en" | "pt" | "es";
export type RentalCategory = "tables" | "balloons" | "backdrops" | "decor" | "rentals";

export type RentalItem = {
  id: string;
  category: RentalCategory;
  name: Record<Locale, string>;
  description: Record<Locale, string>;
  price: number;
  icon: string | null;
  photo_url: string | null;
  photo_url_transparent: string | null;
  active: boolean;
  sort_order: number;
};

export async function listRentalItems() {
  const { data, error } = await supabaseAdmin()
    .from("rental_items")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return data as RentalItem[];
}

export async function createRentalItem(item: Omit<RentalItem, "id">) {
  const { error } = await supabaseAdmin().from("rental_items").insert(item);
  if (error) throw new Error(error.message);
}

export async function updateRentalItem(id: string, item: Partial<Omit<RentalItem, "id">>) {
  const { error } = await supabaseAdmin().from("rental_items").update(item).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteRentalItem(id: string) {
  const { error } = await supabaseAdmin().from("rental_items").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
