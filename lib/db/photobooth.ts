import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Locale } from "./rental-items";

export type PhotoboothPackage = {
  id: string;
  name: string;
  price: number;
  features: Record<Locale, string>[];
  active: boolean;
  sort_order: number;
};

export async function listPhotoboothPackages() {
  const { data, error } = await supabaseAdmin()
    .from("photobooth_packages")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return data as PhotoboothPackage[];
}

export async function updatePhotoboothPackage(
  id: string,
  pkg: Partial<Omit<PhotoboothPackage, "id">>
) {
  const { error } = await supabaseAdmin()
    .from("photobooth_packages")
    .update(pkg)
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function createPhotoboothPackage(pkg: Omit<PhotoboothPackage, "id">) {
  const { error } = await supabaseAdmin().from("photobooth_packages").insert(pkg);
  if (error) throw new Error(error.message);
}
