import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import type { Product } from "@/lib/marketplace-data";

// ---------- Tipos da API (contrato da fatia 2) ----------

export type ApiMoney = { amount: number; currency: string };

export type ApiVariant = {
  id: string;
  sku: string;
  attributes: Record<string, string>;
  price: ApiMoney;
  old_price: ApiMoney | null;
  stock: number;
};

export type ApiProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  brand: string | null;
  condition: string;
  category: { slug: string; name: string };
  store: { id: string; slug: string; name: string };
  price: ApiMoney;
  old_price: ApiMoney | null;
  rating: number;
  reviews: number;
  sold: number;
  stock: number;
  featured: boolean;
  image: string | null;
  images: { url: string; alt: string }[];
  variants?: ApiVariant[];
};

export type ApiPage<T> = {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
};

export type ProductSort = "featured" | "newest" | "popular" | "rating" | "price_asc" | "price_desc";

export type ProductFilters = {
  q?: string | undefined;
  category?: string | undefined;
  /** Pede só estes produtos (máx. 48). */
  slugs?: string[] | undefined;
  /** Em Kwanzas (inteiros); a conversão para unidades menores é feita aqui. */
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  onSale?: boolean | undefined;
  minRating?: number | undefined;
  featured?: boolean | undefined;
  sort?: ProductSort | undefined;
  page?: number | undefined;
  perPage?: number | undefined;
};

// ---------- Conversões ----------

/** AOA tem 2 casas decimais: a API fala em unidades menores (cêntimos). */
const MINOR_UNITS = 100;
const toUnits = (money: ApiMoney) => money.amount / MINOR_UNITS;

const PLACEHOLDER_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><rect width='400' height='400' fill='#eee'/></svg>",
  );

/** Converte o produto da API no tipo `Product` usado pelo frontend (id = slug). */
export function toProduct(product: ApiProduct): Product {
  const color = product.variants?.[0]?.attributes["color"] ?? "";
  return {
    id: product.slug,
    name: product.name,
    category: product.category.name,
    image: product.image ?? PLACEHOLDER_IMAGE,
    price: toUnits(product.price),
    ...(product.old_price ? { oldPrice: toUnits(product.old_price) } : {}),
    rating: product.rating,
    reviews: product.reviews,
    seller: product.store.name,
    sold: product.sold,
    stock: product.stock,
    description: product.description,
    ...(product.featured ? { featured: true } : {}),
    color,
  };
}

export function toQueryString(filters: ProductFilters): string {
  const params = new URLSearchParams();
  const set = (key: string, value: string | number | undefined) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  };

  set("q", filters.q?.trim());
  set("category", filters.category);
  if (filters.slugs && filters.slugs.length > 0) set("slugs", filters.slugs.join(","));
  if (filters.minPrice !== undefined) set("price_min", Math.round(filters.minPrice * MINOR_UNITS));
  if (filters.maxPrice !== undefined) set("price_max", Math.round(filters.maxPrice * MINOR_UNITS));
  if (filters.onSale) set("on_sale", 1);
  set("rating_min", filters.minRating);
  if (filters.featured) set("featured", 1);
  set("sort", filters.sort);
  set("page", filters.page);
  set("per_page", filters.perPage);

  const query = params.toString();
  return query ? `?${query}` : "";
}

// ---------- Pedidos ----------

export const fetchProducts = (filters: ProductFilters, signal?: AbortSignal) =>
  api<ApiPage<ApiProduct>>(`/products${toQueryString(filters)}`, signal ? { signal } : {});

export const fetchProduct = async (slug: string, signal?: AbortSignal) =>
  (
    await api<{ data: ApiProduct }>(
      `/products/${encodeURIComponent(slug)}`,
      signal ? { signal } : {},
    )
  ).data;

export const fetchRelated = async (slug: string, limit: number, signal?: AbortSignal) =>
  (
    await api<{ data: ApiProduct[] }>(
      `/products/${encodeURIComponent(slug)}/related?limit=${limit}`,
      signal ? { signal } : {},
    )
  ).data;

// ---------- React Query ----------

export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: ["product", slug],
    queryFn: ({ signal }) => fetchProduct(slug, signal),
    staleTime: 60_000,
  });

export function useProducts(filters: ProductFilters) {
  return useQuery({
    queryKey: ["products", filters],
    queryFn: ({ signal }) => fetchProducts(filters, signal),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export function useRelatedProducts(slug: string, limit = 4) {
  return useQuery({
    queryKey: ["products", "related", slug, limit],
    queryFn: ({ signal }) => fetchRelated(slug, limit, signal),
    staleTime: 60_000,
  });
}

export const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404;
