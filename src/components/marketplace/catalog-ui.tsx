import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductGrid } from "@/components/marketplace/storefront";
import { toProduct, useProducts, type ProductFilters } from "@/lib/catalog";

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="product-grid" role="status" aria-label="A carregar produtos">
      {Array.from({ length: count }, (_, index) => (
        <div className="product-card" key={index}>
          <Skeleton className="aspect-square w-full" />
          <div className="product-card-details space-y-2">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/4" />
            <Skeleton className="h-5 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function QueryError({
  message = "Não foi possível carregar os produtos.",
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  return (
    <div className="empty-state listing-empty" role="alert">
      <RefreshCw aria-hidden="true" />
      <h2>{message}</h2>
      <p>Verifique a ligação e tente novamente.</p>
      <Button variant="outline" onClick={onRetry}>
        Tentar de novo
      </Button>
    </div>
  );
}

/** Uma prateleira de produtos vinda da API (início, destaques, novidades). */
export function ProductShelf({ filters }: { filters: ProductFilters }) {
  const query = useProducts(filters);
  if (query.isPending) return <ProductGridSkeleton count={filters.perPage ?? 4} />;
  if (query.isError) return <QueryError onRetry={() => void query.refetch()} />;
  return <ProductGrid items={query.data.data.map(toProduct)} />;
}
