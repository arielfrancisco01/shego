import { api, ApiError } from "@/lib/api";
import type { ApiMoney, ApiProduct } from "@/lib/catalog";
import type { CartLine } from "@/lib/marketplace-data";

// ---------- Tipos da API (contrato da fatia 3) ----------

export type ApiCartItem = {
  product: string; // slug
  variant_id: string;
  quantity: number;
  available: number;
  unit_price: ApiMoney;
  line_total: ApiMoney;
};

export type ApiCart = { items: ApiCartItem[]; item_count: number; subtotal: ApiMoney };

/** Máximo de unidades por linha da sacola (igual ao do servidor). */
export const MAX_PER_LINE = 10;

// ---------- Sacola ----------

export const cartToLines = (cart: ApiCart): CartLine[] =>
  cart.items.map((item) => ({ productId: item.product, quantity: item.quantity }));

export const fetchCart = async () => (await api<{ data: ApiCart }>("/cart")).data;

export const putCartItem = async (product: string, quantity: number) =>
  (await api<{ data: ApiCart }>("/cart/items", { method: "PUT", body: { product, quantity } }))
    .data;

export const deleteCart = async () =>
  (await api<{ data: ApiCart }>("/cart", { method: "DELETE" })).data;

export const mergeCart = async (lines: CartLine[]) =>
  (
    await api<{ data: ApiCart }>("/cart/merge", {
      method: "POST",
      body: {
        items: lines.map((line) => ({
          product: line.productId,
          quantity: Math.min(MAX_PER_LINE, Math.max(1, line.quantity)),
        })),
      },
    })
  ).data;

// ---------- Favoritos (a API devolve produtos; a loja só precisa dos slugs) ----------

const slugsOf = (products: ApiProduct[]) => products.map((product) => product.slug);

export const fetchFavorites = async () =>
  slugsOf((await api<{ data: ApiProduct[] }>("/me/favorites")).data);

export const putFavorite = (slug: string) =>
  api(`/me/favorites/${encodeURIComponent(slug)}`, { method: "PUT" });

export const deleteFavorite = (slug: string) =>
  api(`/me/favorites/${encodeURIComponent(slug)}`, { method: "DELETE" });

export const mergeFavorites = async (slugs: string[]) =>
  slugsOf(
    (await api<{ data: ApiProduct[] }>("/me/favorites/merge", { method: "POST", body: { slugs } }))
      .data,
  );

/** Mensagem curta para mostrar ao utilizador quando uma operação falha. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.fieldErrors()["quantity"] ?? error.message;
  return "Ocorreu um erro inesperado.";
}
