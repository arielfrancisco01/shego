import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyAddress, toAddressInput } from "@/components/marketplace/address-ui";
import {
  deliveryStatusLabel,
  isDeliveryOpen,
  newIdempotencyKey,
  orderStatusLabel,
  placeOrder,
  toKwanzas,
} from "@/lib/orders-api";

describe("textos e conversões", () => {
  it("traduz estados conhecidos e devolve o original para os desconhecidos", () => {
    expect(orderStatusLabel("placed")).toBe("Recebida");
    expect(deliveryStatusLabel("in_transit")).toBe("A caminho");
    expect(deliveryStatusLabel("qualquer-coisa")).toBe("qualquer-coisa");
  });

  it("converte unidades menores em Kwanzas", () => {
    expect(toKwanzas({ amount: 8_550_000, currency: "AOA" })).toBe(85_500);
  });

  it("sabe quando a entrega está em curso", () => {
    expect(["awaiting_courier", "assigned", "in_transit"].every(isDeliveryOpen)).toBe(true);
    expect(isDeliveryOpen("delivered")).toBe(false);
    expect(isDeliveryOpen("cancelled")).toBe(false);
    expect(isDeliveryOpen(undefined)).toBe(false);
  });

  it("gera chaves de idempotência únicas e com tamanho aceite pela API (10 a 80)", () => {
    const keys = new Set(Array.from({ length: 20 }, newIdempotencyKey));
    expect(keys.size).toBe(20);
    for (const key of keys) {
      expect(key.length).toBeGreaterThanOrEqual(10);
      expect(key.length).toBeLessThanOrEqual(80);
    }
  });
});

describe("toAddressInput", () => {
  it("omite campos vazios e só envia coordenadas quando há latitude e longitude", () => {
    const base = emptyAddress({
      recipient_name: " Ariel ",
      phone: "923456789",
      province: "luanda",
      municipality: "Cacuaco",
      street: "Rua 5",
    });

    expect(toAddressInput(base)).toEqual({
      recipient_name: "Ariel",
      phone: "923456789",
      province: "luanda",
      municipality: "Cacuaco",
      street: "Rua 5",
    });

    const full = toAddressInput({
      ...base,
      label: "Casa",
      reference: "Perto da escola",
      latitude: -8.8,
      longitude: 13.2,
      is_default: true,
    });
    expect(full).toMatchObject({
      label: "Casa",
      reference: "Perto da escola",
      latitude: -8.8,
      longitude: 13.2,
      is_default: true,
    });

    expect("latitude" in toAddressInput({ ...base, latitude: -8.8 })).toBe(false);
  });
});

describe("placeOrder", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    document.cookie = "XSRF-TOKEN=t; path=/";
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.cookie = "XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
  });

  it("envia o cabeçalho Idempotency-Key e devolve a encomenda", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: { number: "SH-2026-000001" } }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const order = await placeOrder(
      { payment_method: "cash_on_delivery", address_id: "A".repeat(26) },
      "chave-0123456789",
    );

    expect(order.number).toBe("SH-2026-000001");
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/checkout$/);
    const headers = init.headers as Record<string, string>;
    expect(headers["Idempotency-Key"]).toBe("chave-0123456789");
    expect(headers["X-XSRF-TOKEN"]).toBe("t");
    expect(JSON.parse(init.body as string)).toEqual({
      payment_method: "cash_on_delivery",
      address_id: "A".repeat(26),
    });
  });
});
