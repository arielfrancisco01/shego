import { useMemo } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchProducts, toProduct } from "@/lib/catalog";
import type { CartLine, Product } from "@/lib/marketplace-data";

const MAX_SLUGS = 48;

/** Carrega os produtos pelos slugs (sacola, favoritos). Os dados vêm sempre do catálogo. */
export function useProductsBySlugs(slugs: string[]) {
  const key = useMemo(() => [...new Set(slugs)].sort().slice(0, MAX_SLUGS), [slugs]);

  const query = useQuery({
    queryKey: ["products", "by-slugs", key],
    queryFn: async ({ signal }): Promise<Product[]> =>
      (await fetchProducts({ slugs: key, perPage: MAX_SLUGS }, signal)).data.map(toProduct),
    enabled: key.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const byId = useMemo(
    () => new Map((query.data ?? []).map((product) => [product.id, product])),
    [query.data],
  );

  return {
    byId,
    isPending: key.length > 0 && query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}

/** Linhas da sacola com o produto completo e o subtotal (em Kwanzas), pelo preço actual do catálogo. */
export function useCartLines(cart: CartLine[]) {
  const { byId, isPending, isError, refetch } = useProductsBySlugs(
    cart.map((line) => line.productId),
  );

  return useMemo(() => {
    const lines = cart.flatMap((line) => {
      const product = byId.get(line.productId);
      return product ? [{ ...line, product }] : [];
    });
    const subtotal = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
    return { lines, subtotal, isPending, isError, refetch };
  }, [cart, byId, isPending, isError, refetch]);
}

/** Produtos favoritos, pela ordem dos favoritos. */
export function useFavoriteProducts(favorites: string[]) {
  const { byId, isPending, isError, refetch } = useProductsBySlugs(favorites);

  return useMemo(() => {
    const saved = favorites.flatMap((id) => {
      const product = byId.get(id);
      return product ? [product] : [];
    });
    return { saved, isPending, isError, refetch };
  }, [favorites, byId, isPending, isError, refetch]);
}
