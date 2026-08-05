import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Party with Mi",
  description:
    "Full-service event decor, a rentable furniture & balloon-structure library, and 360 photobooth service across Massachusetts, Rhode Island, Connecticut & New Hampshire.",
};

// Applies to every route in the app (public site + all /admin pages): none of
// them should ever be statically prerendered at build time — the public page
// needs live Supabase data on every visit, and the admin pages are
// auth-gated per-request anyway. This also avoids build failures if Supabase
// has a transient hiccup during `next build`.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
