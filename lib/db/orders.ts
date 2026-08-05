import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type OrderStatus = "new" | "quoted" | "confirmed" | "declined" | "completed";
export type OrderType =
  | "rental_checkout"
  | "design_studio_quote"
  | "photobooth_booking"
  | "full_setup_request";

export type Order = {
  id: string;
  type: OrderType;
  status: OrderStatus;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  customer_address: string | null;
  event_date: string | null;
  event_location: string | null;
  event_time: string | null;
  setup_available_time: string | null;
  items: { item_id: string; name: string; qty: number; price: number }[] | null;
  subtotal: number | null;
  total: number | null;
  package_id: string | null;
  package_name: string | null;
  locale: string;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
};

export async function listOrders(filters: { status?: string; type?: string } = {}) {
  let query = supabaseAdmin()
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.type) query = query.eq("type", filters.type);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data as Order[];
}

export async function getOrder(id: string) {
  const { data, error } = await supabaseAdmin()
    .from("orders")
    .select("*")
    .eq("id", id)
    .single();
  if (error) throw new Error(error.message);
  return data as Order;
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
  adminNotes?: string
) {
  const { error } = await supabaseAdmin()
    .from("orders")
    .update({ status, ...(adminNotes !== undefined ? { admin_notes: adminNotes } : {}) })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export type NewOrderInput = {
  type: OrderType;
  customer_name: string;
  customer_email: string;
  customer_phone?: string | null;
  customer_address?: string | null;
  event_date?: string | null;
  event_location?: string | null;
  event_time?: string | null;
  setup_available_time?: string | null;
  items?: Order["items"];
  subtotal?: number | null;
  total?: number | null;
  package_id?: string | null;
  package_name?: string | null;
  locale: string;
};

export async function createOrder(input: NewOrderInput) {
  const { data, error } = await supabaseAdmin()
    .from("orders")
    .insert({ ...input, status: "new" })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

// Placeholder name used when we only have an email so far (cart opened, checkout not
// finished) — lets the order show up in Pedidos as a lead even if the visitor never
// completes the form. Real name overwrites it in completeOrder.
const PENDING_NAME = "(pendente / pending)";

export async function createLeadOrder(input: {
  type: OrderType;
  customer_email: string;
  locale: string;
  items?: Order["items"];
  total?: number | null;
}) {
  const { data, error } = await supabaseAdmin()
    .from("orders")
    .insert({ ...input, customer_name: PENDING_NAME, status: "new" })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

export async function completeOrder(id: string, input: Omit<NewOrderInput, "type">) {
  const { error } = await supabaseAdmin().from("orders").update(input).eq("id", id);
  if (error) throw new Error(error.message);
}
