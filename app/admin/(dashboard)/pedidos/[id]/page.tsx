import { getOrder } from "@/lib/db/orders";
import { saveOrderStatus } from "./actions";
import styles from "./detail.module.css";

const STATUS_OPTIONS = [
  ["new", "Novo"],
  ["quoted", "Orçado"],
  ["confirmed", "Confirmado"],
  ["declined", "Recusado"],
  ["completed", "Concluído"],
] as const;

export default async function PedidoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrder(id);
  const saveWithId = saveOrderStatus.bind(null, order.id);

  return (
    <div>
      <h1>{order.customer_name}</h1>
      <p className={styles.subtitle}>
        {order.type} · recebido em {new Date(order.created_at).toLocaleString("pt-BR")}
      </p>

      <div className={styles.grid}>
        <section className={styles.card}>
          <h2>Cliente</h2>
          <dl>
            <dt>E-mail</dt>
            <dd>{order.customer_email}</dd>
            <dt>Telefone</dt>
            <dd>{order.customer_phone ?? "—"}</dd>
            <dt>Endereço</dt>
            <dd>{order.customer_address ?? "—"}</dd>
          </dl>
        </section>

        <section className={styles.card}>
          <h2>Evento</h2>
          <dl>
            <dt>Data</dt>
            <dd>{order.event_date ?? "—"}</dd>
            <dt>Local</dt>
            <dd>{order.event_location ?? "—"}</dd>
            <dt>Horário</dt>
            <dd>{order.event_time ?? "—"}</dd>
            <dt>Disponibilidade p/ setup</dt>
            <dd>{order.setup_available_time ?? "—"}</dd>
          </dl>
        </section>

        {order.items && order.items.length > 0 && (
          <section className={styles.card}>
            <h2>Itens</h2>
            <ul className={styles.items}>
              {order.items.map((item, i) => (
                <li key={i}>
                  {item.qty}x {item.name} — ${item.price}
                </li>
              ))}
            </ul>
            <p className={styles.total}>
              Total: ${order.total ?? order.subtotal ?? "—"}
            </p>
          </section>
        )}

        {order.package_name && (
          <section className={styles.card}>
            <h2>Pacote</h2>
            <p>{order.package_name}</p>
            <p className={styles.total}>Total: ${order.total ?? "—"}</p>
          </section>
        )}

        <section className={styles.card}>
          <h2>Status &amp; notas internas</h2>
          <form action={saveWithId} className={styles.statusForm}>
            <select name="status" defaultValue={order.status}>
              {STATUS_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <textarea
              name="admin_notes"
              defaultValue={order.admin_notes ?? ""}
              placeholder="Notas internas (só a equipe vê)"
              rows={4}
            />
            <button type="submit">Salvar</button>
          </form>
        </section>
      </div>
    </div>
  );
}
