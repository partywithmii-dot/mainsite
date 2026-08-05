import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type EventType =
  | "wedding"
  | "birthday"
  | "sweet16"
  | "babyshower"
  | "baptism"
  | "other";

export type GalleryPhoto = {
  id: string;
  image_url: string;
  event_type: EventType;
  caption: string | null;
  active: boolean;
  sort_order: number;
};

export async function listGalleryPhotos() {
  const { data, error } = await supabaseAdmin()
    .from("gallery_photos")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return data as GalleryPhoto[];
}

export async function createGalleryPhoto(photo: Omit<GalleryPhoto, "id">) {
  const { error } = await supabaseAdmin().from("gallery_photos").insert(photo);
  if (error) throw new Error(error.message);
}

export async function updateGalleryPhoto(id: string, photo: Partial<Omit<GalleryPhoto, "id">>) {
  const { error } = await supabaseAdmin().from("gallery_photos").update(photo).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteGalleryPhoto(id: string) {
  const { error } = await supabaseAdmin().from("gallery_photos").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
