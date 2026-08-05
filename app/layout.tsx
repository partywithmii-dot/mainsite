import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Party with Mi",
  description:
    "Full-service event decor, a rentable furniture & balloon-structure library, and 360 photobooth service across Massachusetts, Rhode Island, Connecticut & New Hampshire.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
