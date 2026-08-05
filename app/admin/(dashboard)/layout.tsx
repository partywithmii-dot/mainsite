import type { ReactNode } from "react";
import Link from "next/link";
import { logout } from "../login/actions";
import styles from "./admin.module.css";

const NAV = [
  { href: "/admin/pedidos", label: "Pedidos" },
  { href: "/admin/acervo", label: "Acervo" },
  { href: "/admin/hero", label: "Hero" },
  { href: "/admin/galeria", label: "Galeria" },
  { href: "/admin/photobooth", label: "Photobooth" },
  { href: "/admin/photobooth-videos", label: "Vídeos Photobooth" },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>Party with Mi</div>
        <nav>
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className={styles.navLink}>
              {item.label}
            </Link>
          ))}
        </nav>
        <form action={logout} className={styles.logoutForm}>
          <button type="submit" className={styles.logoutButton}>
            Sair
          </button>
        </form>
      </aside>
      <main className={styles.content}>{children}</main>
    </div>
  );
}
