import Link from "next/link";
import { listOrders } from "@/lib/db/orders";
import styles from "./pedidos.module.css";

const STATUS_LABEL: Record<string, string> = {
  new: "Novo",
  quoted: "Orçado",
  confirmed: "Confirmado",
  declined: "Recusado",
  completed: "Concluído",
};

const TYPE_LABEL: Record<string, string> = {
  rental_checkout: "Aluguel",
  design_studio_quote: "Design Studio",
  photobooth_booking: "Photobooth",
  full_setup_request: "Full Setup",
};

export default async function PedidosPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; type?: string }>;
}) {
  const params = await searchParams;
  const orders = await listOrders(params);

  return (
    <div>
      <h1>Pedidos</h1>

      <div className={styles.filters}>
        <FilterLink label="Todos" active={!params.status} href="/admin/pedidos" />
        {Object.entries(STATUS_LABEL).map(([value, label]) => (
          <FilterLink
            key={value}
            label={label}
            active={params.status === value}
            href={`/admin/pedidos?status=${value}`}
          />
        ))}
      </div>

      <table className={styles.table}>
        <thead>
          <tr>
            <th>Cliente</th>
            <th>Tipo</th>
            <th>Status</th>
            <th>Data do evento</th>
            <th>Total</th>
            <th>Recebido em</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>
                <Link href={`/admin/pedidos/${order.id}`}>{order.customer_name}</Link>
              </td>
              <td>{TYPE_LABEL[order.type]}</td>
              <td>
                <span className={styles.badge} data-status={order.status}>
                  {STATUS_LABEL[order.status]}
                </span>
              </td>
              <td>{order.event_date ?? "—"}</td>
              <td>{order.total != null ? `$${order.total}` : "—"}</td>
              <td>{new Date(order.created_at).toLocaleDateString("pt-BR")}</td>
            </tr>
          ))}
          {orders.length === 0 && (
            <tr>
              <td colSpan={6} className={styles.empty}>
                Nenhum pedido ainda.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function FilterLink({
  label,
  active,
  href,
}: {
  label: string;
  active: boolean;
  href: string;
}) {
  return (
    <Link href={href} className={styles.filterLink} data-active={active}>
      {label}
    </Link>
  );
}
