"use server";

import { revalidatePath } from "next/cache";
import { updateOrderStatus, type OrderStatus } from "@/lib/db/orders";

export async function saveOrderStatus(orderId: string, formData: FormData) {
  const status = String(formData.get("status")) as OrderStatus;
  const adminNotes = String(formData.get("admin_notes") ?? "");

  await updateOrderStatus(orderId, status, adminNotes);
  revalidatePath(`/admin/pedidos/${orderId}`);
  revalidatePath("/admin/pedidos");
}
