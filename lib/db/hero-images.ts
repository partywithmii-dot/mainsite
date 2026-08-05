import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type HeroImage = {
  id: string;
  image_url: string;
  active: boolean;
  sort_order: number;
};

export async function listHeroImages() {
  const { data, error } = await supabaseAdmin()
    .from("hero_images")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) {
    // Table not created yet (migration 0002 pending) — degrade to the default
    // hero visual instead of taking down the whole homepage.
    if (error.code === "PGRST205") return [];
    throw new Error(error.message);
  }
  return data as HeroImage[];
}

export async function createHeroImage(image: Omit<HeroImage, "id">) {
  const { error } = await supabaseAdmin().from("hero_images").insert(image);
  if (error) throw new Error(error.message);
}

export async function updateHeroImage(id: string, image: Partial<Omit<HeroImage, "id">>) {
  const { error } = await supabaseAdmin().from("hero_images").update(image).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteHeroImage(id: string) {
  const { error } = await supabaseAdmin().from("hero_images").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
