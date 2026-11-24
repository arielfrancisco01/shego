import { StrictMode, type ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";
import { MarketplaceProvider, useMarketplace } from "@/lib/marketplace-store";
import type { ApiCart } from "@/lib/shop-api";

// ---- dependências simuladas ----
const authState: { status: "loading" | "guest" | "authenticated"; user: { id: string } | null } = {
  status: "guest",
  user: null,
};
vi.mock("@/lib/auth", () => ({ useAuth: () => authState }));

const toast = vi.hoisted(() => ({ error: vi.fn(), info: vi.fn(), success: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const shop = vi.hoisted(() => ({
  fetchCart: vi.fn(),
  putCartItem: vi.fn(),
  deleteCart: vi.fn(),
  mergeCart: vi.fn(),
  fetchFavorites: vi.fn(),
  putFavorite: vi.fn(),
  deleteFavorite: vi.fn(),
  mergeFavorites: vi.fn(),
}));
vi.mock("@/lib/shop-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/shop-api")>()),
  ...shop,
}));

const money = { amount: 100, currency: "AOA" };
const apiCart = (lines: [string, number][]): ApiCart => ({
  items: lines.map(([product, quantity]) => ({
    product,
    variant_id: `V-${product}`,
    quantity,
    available: 10,
    unit_price: money,
    line_total: money,
  })),
  item_count: lines.reduce((sum, [, quantity]) => sum + quantity, 0),
  subtotal: money,
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <StrictMode>
    <MarketplaceProvider>{children}</MarketplaceProvider>
  </StrictMode>
);

function setup() {
  return renderHook(() => useMarketplace(), { wrapper });
}

beforeEach(() => {
  localStorage.clear();
  authState.status = "guest";
  authState.user = null;
  Object.values(shop).forEach((mock) => mock.mockReset());
  Object.values(toast).forEach((mock) => mock.mockReset());
});

afterEach(() => localStorage.clear());

describe("sacola e favoritos de visitante", () => {
  it("guarda no navegador, limita a 10 por produto e remove com quantidade 0", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.ready).toBe(true));

    act(() => result.current.addToCart("tenis-runner", 2));
    act(() => result.current.addToCart("tenis-runner", 20));
    expect(result.current.cart).toEqual([{ productId: "tenis-runner", quantity: 10 }]);

    act(() => result.current.addToCart("tenis-runner"));
    expect(toast.info).toHaveBeenCalled();

    act(() => result.current.toggleFavorite("mala-aurora"));
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem("shego-cart") ?? "[]")).toHaveLength(1),
    );
    expect(JSON.parse(localStorage.getItem("shego-favorites") ?? "[]")).toEqual(["mala-aurora"]);

    act(() => result.current.removeFromCart("tenis-runner"));
    expect(result.current.cart).toEqual([]);
    expect(shop.putCartItem).not.toHaveBeenCalled();
  });

  it("recupera o que estava guardado no navegador", async () => {
    localStorage.setItem("shego-cart", JSON.stringify([{ productId: "a", quantity: 3 }]));
    localStorage.setItem("shego-favorites", JSON.stringify(["b"]));

    const { result } = setup();
    await waitFor(() => expect(result.current.ready).toBe(true));

    expect(result.current.cart).toEqual([{ productId: "a", quantity: 3 }]);
    expect(result.current.favorites).toEqual(["b"]);
  });
});

describe("utilizador autenticado", () => {
  beforeEach(() => {
    authState.status = "authenticated";
    authState.user = { id: "U1" };
  });

  it("funde uma só vez o que o visitante tinha no navegador e apaga-o", async () => {
    localStorage.setItem("shego-cart", JSON.stringify([{ productId: "a", quantity: 2 }]));
    localStorage.setItem("shego-favorites", JSON.stringify(["b"]));
    shop.mergeCart.mockResolvedValue(apiCart([["a", 5]]));
    shop.mergeFavorites.mockResolvedValue(["b", "c"]);

    const { result } = setup(); // StrictMode corre os efeitos duas vezes
    await waitFor(() => expect(result.current.ready).toBe(true));

    expect(shop.mergeCart).toHaveBeenCalledTimes(1);
    expect(shop.mergeCart).toHaveBeenCalledWith([{ productId: "a", quantity: 2 }]);
    expect(shop.mergeFavorites).toHaveBeenCalledTimes(1);
    expect(shop.fetchCart).not.toHaveBeenCalled();
    expect(result.current.cart).toEqual([{ productId: "a", quantity: 5 }]);
    expect(result.current.favorites).toEqual(["b", "c"]);
    expect(localStorage.getItem("shego-cart")).toBeNull();
    expect(localStorage.getItem("shego-favorites")).toBeNull();
  });

  it("sem dados locais, carrega a sacola e os favoritos do servidor", async () => {
    shop.fetchCart.mockResolvedValue(apiCart([["a", 1]]));
    shop.fetchFavorites.mockResolvedValue(["x"]);

    const { result } = setup();
    await waitFor(() => expect(result.current.ready).toBe(true));

    expect(shop.mergeCart).not.toHaveBeenCalled();
    expect(result.current.cart).toEqual([{ productId: "a", quantity: 1 }]);
    expect(result.current.favorites).toEqual(["x"]);
  });

  it("actualiza a interface de imediato e confirma com o servidor", async () => {
    shop.fetchCart.mockResolvedValue(apiCart([]));
    shop.fetchFavorites.mockResolvedValue([]);
    shop.putCartItem.mockResolvedValue(apiCart([["a", 3]]));

    const { result } = setup();
    await waitFor(() => expect(result.current.ready).toBe(true));

    act(() => result.current.addToCart("a", 3));
    expect(result.current.cart).toEqual([{ productId: "a", quantity: 3 }]); // optimista

    await waitFor(() => expect(shop.putCartItem).toHaveBeenCalledWith("a", 3));
    expect(localStorage.getItem("shego-cart")).toBeNull(); // nada do servidor vai para o navegador
  });

  it("repõe o estado do servidor e avisa quando o pedido falha (ex.: sem stock)", async () => {
    shop.fetchCart.mockResolvedValueOnce(apiCart([])).mockResolvedValueOnce(apiCart([["a", 1]]));
    shop.fetchFavorites.mockResolvedValue([]);
    shop.putCartItem.mockRejectedValue(
      new ApiError({
        title: "Dados inválidos",
        status: 422,
        errors: { quantity: ["Só existem 1 unidades disponíveis."] },
      }),
    );

    const { result } = setup();
    await waitFor(() => expect(result.current.ready).toBe(true));

    act(() => result.current.addToCart("a", 5));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Só existem 1 unidades disponíveis."),
    );
    await waitFor(() => expect(result.current.cart).toEqual([{ productId: "a", quantity: 1 }]));
  });

  it("guarda e remove favoritos no servidor, pela ordem das acções", async () => {
    shop.fetchCart.mockResolvedValue(apiCart([]));
    shop.fetchFavorites.mockResolvedValue([]);
    shop.putFavorite.mockResolvedValue(undefined);
    shop.deleteFavorite.mockResolvedValue(undefined);

    const { result } = setup();
    await waitFor(() => expect(result.current.ready).toBe(true));

    act(() => result.current.toggleFavorite("a"));
    expect(result.current.favorites).toEqual(["a"]);
    act(() => result.current.toggleFavorite("a"));
    expect(result.current.favorites).toEqual([]);

    await waitFor(() => expect(shop.deleteFavorite).toHaveBeenCalledWith("a"));
    expect(shop.putFavorite).toHaveBeenCalledWith("a");
  });

  it("esvazia o estado quando o utilizador termina a sessão", async () => {
    shop.fetchCart.mockResolvedValue(apiCart([["a", 2]]));
    shop.fetchFavorites.mockResolvedValue(["x"]);

    const { result, rerender } = setup();
    await waitFor(() => expect(result.current.cart).toHaveLength(1));

    authState.status = "guest";
    authState.user = null;
    rerender();

    await waitFor(() => expect(result.current.cart).toEqual([]));
    expect(result.current.favorites).toEqual([]);
  });
});
