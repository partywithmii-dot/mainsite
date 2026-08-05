"use server";

import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { setSessionCookie, clearSessionCookie } from "@/lib/auth/session";

export async function login(_prevState: string | undefined, formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const { data, error } = await supabaseAdmin().auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.session) {
    return "E-mail ou senha incorretos.";
  }

  await setSessionCookie(data.session.access_token, data.session.expires_in);
  redirect("/admin/pedidos");
}

export async function logout() {
  await clearSessionCookie();
  redirect("/admin/login");
}
