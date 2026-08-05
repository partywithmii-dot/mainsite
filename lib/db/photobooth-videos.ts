import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type PhotoboothVideo = {
  id: string;
  video_url: string;
  active: boolean;
  sort_order: number;
};

export async function listPhotoboothVideos() {
  const { data, error } = await supabaseAdmin()
    .from("photobooth_videos")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) {
    if (error.code === "PGRST205") return [];
    throw new Error(error.message);
  }
  return data as PhotoboothVideo[];
}

export async function createPhotoboothVideo(video: Omit<PhotoboothVideo, "id">) {
  const { error } = await supabaseAdmin().from("photobooth_videos").insert(video);
  if (error) throw new Error(error.message);
}

export async function updatePhotoboothVideo(id: string, video: Partial<Omit<PhotoboothVideo, "id">>) {
  const { error } = await supabaseAdmin().from("photobooth_videos").update(video).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deletePhotoboothVideo(id: string) {
  const { error } = await supabaseAdmin().from("photobooth_videos").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
