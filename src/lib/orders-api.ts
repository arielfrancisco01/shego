import { api } from "@/lib/api";
import type { ApiMoney } from "@/lib/catalog";

// ---------- Tipos da API (contrato da fatia 4) ----------

export type Province = { slug: string; name: string };

export type Address = {
  id: string;
  label: string | null;
  recipient_name: string;
  phone: string;
  province: Province;
  municipality: string;
  neighbourhood: string | null;
  street: string;
  reference: string | null;
  latitude: number | null;
  longitude: number | null;
  is_default: boolean;
};

export type AddressInput = {
  label?: string;
  recipient_name: string;
  phone: string;
  province: string;
  municipality: string;
  neighbourhood?: string;
  street: string;
  reference?: string;
  latitude?: number;
  longitude?: number;
  is_default?: boolean;
};

export type PaymentMethod = "cash_on_delivery" | "bank_transfer";

export type OrderAddress = {
  recipient_name: string;
  phone: string;
  province: string;
  municipality: string;
  neighbourhood: string | null;
  street: string;
  reference: string | null;
  latitude: number | null;
  longitude: number | null;
};

export type OrderItem = {
  product: string;
  name: string;
  sku: string;
  quantity: number;
  unit_price: ApiMoney;
  line_total: ApiMoney;
};

export type OrderStore = {
  id: string;
  store: { slug: string; name: string };
  status: string;
  subtotal: ApiMoney;
  items: OrderItem[];
};

export type Order = {
  number: string;
  status: "placed" | "completed" | "cancelled";
  placed_at: string;
  cancelled_at: string | null;
  subtotal: ApiMoney;
  shipping: ApiMoney;
  total: ApiMoney;
  shipping_address: OrderAddress;
  payment: { method: PaymentMethod; status: string } | null;
  delivery: { status: string; code: string | null; delivered_at: string | null } | null;
  can_cancel: boolean;
  stores: OrderStore[];
};

export type OrderPage = {
  data: Order[];
  meta: { current_page: number; last_page: number; total: number };
};

export type CourierStop = {
  id: string;
  status: string;
  store: {
    name: string;
    phone: string | null;
    pickup_address: string | null;
    pickup_reference: string | null;
  };
  items: { name: string; quantity: number }[];
};

export type CourierDelivery = {
  number: string;
  status: string;
  assigned_at: string | null;
  delivered_at: string | null;
  attempts_left: number;
  locked: boolean;
  payment: { method: PaymentMethod; status: string; amount: ApiMoney } | null;
  /** Antes de a entrega ser sua, só a província e o município. */
  destination: Partial<OrderAddress>;
  stops: CourierStop[];
};

// ---------- Texto para o utilizador ----------

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  cash_on_delivery: "Pagamento na entrega",
  bank_transfer: "Transferência bancária",
};

const PAYMENT_STATUS_LABEL: Record<string, string> = {
  pending: "Por pagar",
  paid: "Pago",
  cancelled: "Cancelado",
  refunded: "Reembolsado",
};

const ORDER_STATUS_LABEL: Record<string, string> = {
  placed: "Recebida",
  completed: "Entregue",
  cancelled: "Cancelada",
};

const DELIVERY_STATUS_LABEL: Record<string, string> = {
  awaiting_courier: "À espera de entregador",
  assigned: "Entregador atribuído",
  in_transit: "A caminho",
  delivered: "Entregue",
  cancelled: "Cancelada",
};

const STOP_STATUS_LABEL: Record<string, string> = {
  pending: "Por recolher",
  picked_up: "Recolhido",
  delivered: "Entregue",
  cancelled: "Cancelado",
};

const label = (map: Record<string, string>, key: string) => map[key] ?? key;
export const orderStatusLabel = (status: string) => label(ORDER_STATUS_LABEL, status);
export const deliveryStatusLabel = (status: string) => label(DELIVERY_STATUS_LABEL, status);
export const stopStatusLabel = (status: string) => label(STOP_STATUS_LABEL, status);
export const paymentStatusLabel = (status: string) => label(PAYMENT_STATUS_LABEL, status);

/** AOA tem 2 casas decimais: a API fala em unidades menores. */
export const toKwanzas = (money: ApiMoney) => money.amount / 100;

/** Entregas "em curso": o cliente vê o código e a página actualiza-se sozinha. */
export const isDeliveryOpen = (status: string | undefined) =>
  status === "awaiting_courier" || status === "assigned" || status === "in_transit";

/** Uma chave nova por tentativa de compra; repeti-la devolve a mesma encomenda. */
export const newIdempotencyKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `k-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

// ---------- Pedidos ----------

export type ReverseGeocodeResult = {
  province: Province | null;
  municipality: string | null;
  neighbourhood: string | null;
  street: string | null;
};

/** Morada aproximada a partir de coordenadas (campos que não identifica vêm a null). */
export const reverseGeocode = async (latitude: number, longitude: number) =>
  (await api<{ data: ReverseGeocodeResult }>(`/geo/reverse?lat=${latitude}&lng=${longitude}`)).data;

export const fetchProvinces = async () => (await api<{ data: Province[] }>("/geo/provinces")).data;

export const fetchAddresses = async () => (await api<{ data: Address[] }>("/me/addresses")).data;
export const createAddress = async (input: AddressInput) =>
  (await api<{ data: Address }>("/me/addresses", { method: "POST", body: input })).data;
export const updateAddress = async (id: string, input: AddressInput) =>
  (await api<{ data: Address }>(`/me/addresses/${id}`, { method: "PUT", body: input })).data;
export const setDefaultAddress = async (id: string) =>
  (await api<{ data: Address }>(`/me/addresses/${id}/default`, { method: "PUT" })).data;
export const deleteAddress = (id: string) => api(`/me/addresses/${id}`, { method: "DELETE" });

export type CheckoutInput = {
  payment_method: PaymentMethod;
  address_id?: string;
  address?: AddressInput;
  save_address?: boolean;
};

export const placeOrder = async (input: CheckoutInput, idempotencyKey: string) =>
  (
    await api<{ data: Order }>("/checkout", {
      method: "POST",
      body: input,
      headers: { "Idempotency-Key": idempotencyKey },
    })
  ).data;

export const fetchOrders = (page = 1) => api<OrderPage>(`/me/orders?page=${page}`);
export const fetchOrder = async (number: string) =>
  (await api<{ data: Order }>(`/me/orders/${encodeURIComponent(number)}`)).data;
export const cancelOrder = async (number: string) =>
  (
    await api<{ data: Order }>(`/me/orders/${encodeURIComponent(number)}/cancel`, {
      method: "POST",
    })
  ).data;

export const fetchCourierDeliveries = async (scope: "available" | "mine") =>
  (await api<{ data: CourierDelivery[] }>(`/courier/deliveries?scope=${scope}`)).data;
export const claimDelivery = async (number: string) =>
  (
    await api<{ data: CourierDelivery }>(
      `/courier/deliveries/${encodeURIComponent(number)}/claim`,
      { method: "POST" },
    )
  ).data;
export const pickupStop = async (number: string, stopId: string) =>
  (
    await api<{ data: CourierDelivery }>(
      `/courier/deliveries/${encodeURIComponent(number)}/pickups/${encodeURIComponent(stopId)}`,
      { method: "POST" },
    )
  ).data;
export const confirmDelivery = async (number: string, code: string) =>
  (
    await api<{ data: CourierDelivery }>(
      `/courier/deliveries/${encodeURIComponent(number)}/confirm`,
      {
        method: "POST",
        body: { code },
      },
    )
  ).data;
