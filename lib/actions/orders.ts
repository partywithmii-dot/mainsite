"use server";

import { createOrder, createLeadOrder, completeOrder, type OrderType } from "@/lib/db/orders";

export type CartLine = { item_id: string; name: string; qty: number; price: number };

export async function captureLeadEmail(input: {
  type: OrderType;
  email: string;
  locale: string;
  items?: CartLine[];
  total?: number;
}) {
  const id = await createLeadOrder({
    type: input.type,
    customer_email: input.email,
    locale: input.locale,
    items: input.items ?? null,
    total: input.total ?? null,
  });
  return id;
}

export async function submitRentalOrder(input: {
  leadOrderId?: string | null;
  type: "rental_checkout" | "design_studio_quote";
  name: string;
  address: string;
  date: string;
  location: string;
  phone: string;
  email: string;
  items: CartLine[];
  locale: string;
}) {
  const subtotal = input.items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const fields = {
    customer_name: input.name,
    customer_email: input.email,
    customer_phone: input.phone,
    customer_address: input.address,
    event_date: input.date,
    event_location: input.location,
    items: input.items,
    subtotal,
    total: subtotal,
    locale: input.locale,
  };
  if (input.leadOrderId) {
    await completeOrder(input.leadOrderId, fields);
    return input.leadOrderId;
  }
  return createOrder({ ...fields, type: input.type });
}

export async function submitFullSetupRequest(input: {
  leadOrderId?: string | null;
  name: string;
  date: string;
  location: string;
  phone: string;
  email: string;
  eventTime: string;
  setupTime: string;
  locale: string;
}) {
  const fields = {
    customer_name: input.name,
    customer_email: input.email,
    customer_phone: input.phone,
    event_date: input.date,
    event_location: input.location,
    event_time: input.eventTime,
    setup_available_time: input.setupTime,
    locale: input.locale,
  };
  if (input.leadOrderId) {
    await completeOrder(input.leadOrderId, fields);
    return input.leadOrderId;
  }
  return createOrder({ ...fields, type: "full_setup_request" });
}

export async function submitPhotoboothBooking(input: {
  leadOrderId?: string | null;
  name: string;
  date: string;
  location: string;
  phone: string;
  email: string;
  eventTime: string;
  setupTime: string;
  packageId: string;
  packageName: string;
  total: number;
  locale: string;
}) {
  const fields = {
    customer_name: input.name,
    customer_email: input.email,
    customer_phone: input.phone,
    event_date: input.date,
    event_location: input.location,
    event_time: input.eventTime,
    setup_available_time: input.setupTime,
    package_id: input.packageId,
    package_name: input.packageName,
    total: input.total,
    locale: input.locale,
  };
  if (input.leadOrderId) {
    await completeOrder(input.leadOrderId, fields);
    return input.leadOrderId;
  }
  return createOrder({ ...fields, type: "photobooth_booking" });
}
