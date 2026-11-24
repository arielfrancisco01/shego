import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownWideNarrow, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DemoNote, ProductGrid, Storefront } from "@/components/marketplace/storefront";
import { ProductGridSkeleton, QueryError } from "@/components/marketplace/catalog-ui";
import { toProduct, useProducts, type ProductFilters, type ProductSort } from "@/lib/catalog";
import { categories } from "@/lib/marketplace-data";
import { useDebouncedValue } from "@/lib/use-debounced-value";

export const Route = createFileRoute("/products/")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
    category: typeof search["category"] === "string" ? search["category"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Explorar produtos — Shego" },
      {
        name: "description",
        content: "Explore moda, tecnologia, acessórios e mais no marketplace Shego.",
      },
      { property: "og:title", content: "Explorar produtos — Shego" },
      {
        property: "og:description",
        content: "Descubra produtos de lojas independentes no marketplace Shego.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProductListingPage,
});

/** Converte o texto do campo de preço (Kz) num número válido, ou undefined. */
function toAmount(value: string): number | undefined {
  if (value.trim() === "") return undefined;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : undefined;
}

function ProductListingPage() {
  const { q, category } = Route.useSearch();
  const [sort, setSort] = useState<ProductSort>("featured");
  const [ratingOnly, setRatingOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [minimumPrice, setMinimumPrice] = useState("");
  const [maximumPrice, setMaximumPrice] = useState("");
  const [page, setPage] = useState(1);
  const debouncedMin = useDebouncedValue(minimumPrice);
  const debouncedMax = useDebouncedValue(maximumPrice);

  // Qualquer mudança de filtro volta à primeira página.
  useEffect(
    () => setPage(1),
    [q, category, ratingOnly, onSaleOnly, sort, debouncedMin, debouncedMax],
  );

  const filters = useMemo<ProductFilters>(
    () => ({
      q,
      category,
      minPrice: toAmount(debouncedMin),
      maxPrice: toAmount(debouncedMax),
      onSale: onSaleOnly,
      minRating: ratingOnly ? 4.7 : undefined,
      sort,
      page,
      perPage: 12,
    }),
    [q, category, debouncedMin, debouncedMax, onSaleOnly, ratingOnly, sort, page],
  );
  const query = useProducts(filters);
  const result = query.data;
  const items = useMemo(() => (result ? result.data.map(toProduct) : []), [result]);

  return (
    <Storefront>
      <section className="page-shell site-container">
        <div className="page-topline">
          <Link to="/">Início</Link>
          <span>/</span>
          <span>Explorar</span>
        </div>
        <div className="listing-heading-row">
          <div>
            <span className="eyebrow">Uma boa descoberta começa aqui</span>
            <h1 className="page-title">{category || "Explore a Shego"}</h1>
            <p className="page-description">
              {q ? `Resultados para “${q}”` : "Escolhas independentes, reunidas num só lugar."}
            </p>
          </div>
          <span className="listing-count">{result ? result.meta.total : "…"} produtos</span>
        </div>
        <div className="listing-categories" aria-label="Filtrar por categoria">
          <Link to="/products" search={{ q, category: "" }} data-active={!category}>
            Tudo
          </Link>
          {categories.map((item) => (
            <Link
              key={item.name}
              to="/products"
              search={{ q, category: item.name }}
              data-active={category === item.name}
            >
              {item.name}
            </Link>
          ))}
        </div>
        <div className="listing-toolbar">
          <div className="filter-actions">
            <Button
              variant={ratingOnly ? "default" : "outline"}
              size="sm"
              onClick={() => setRatingOnly(!ratingOnly)}
              aria-pressed={ratingOnly}
            >
              <SlidersHorizontal /> 4,7+ estrelas
            </Button>
            <Button
              variant={onSaleOnly ? "default" : "outline"}
              size="sm"
              onClick={() => setOnSaleOnly(!onSaleOnly)}
              aria-pressed={onSaleOnly}
            >
              Em promoção
            </Button>
          </div>
          <div className="price-filter" role="group" aria-label="Filtrar por intervalo de preço">
            <Input
              type="number"
              min="0"
              aria-label="Preço mínimo em Kwanzas"
              placeholder="Mín. Kz"
              value={minimumPrice}
              onChange={(event) => setMinimumPrice(event.target.value)}
            />
            <span aria-hidden="true">—</span>
            <Input
              type="number"
              min="0"
              aria-label="Preço máximo em Kwanzas"
              placeholder="Máx. Kz"
              value={maximumPrice}
              onChange={(event) => setMaximumPrice(event.target.value)}
            />
          </div>
          <Select value={sort} onValueChange={(value) => setSort(value as ProductSort)}>
            <SelectTrigger className="sort-trigger" aria-label="Ordenar produtos">
              <ArrowDownWideNarrow />
              <SelectValue placeholder="Ordenar por" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="featured">Em destaque</SelectItem>
              <SelectItem value="newest">Mais recentes</SelectItem>
              <SelectItem value="popular">Mais vendidos</SelectItem>
              <SelectItem value="rating">Melhor avaliação</SelectItem>
              <SelectItem value="price_asc">Menor preço</SelectItem>
              <SelectItem value="price_desc">Maior preço</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {query.isPending ? (
          <ProductGridSkeleton count={8} />
        ) : query.isError && !result ? (
          <QueryError onRetry={() => void query.refetch()} />
        ) : items.length ? (
          <>
            <div style={{ opacity: query.isPlaceholderData ? 0.6 : 1 }}>
              <ProductGrid items={items} />
            </div>
            {result && result.meta.last_page > 1 && (
              <nav
                className="listing-pager"
                aria-label="Paginação"
                style={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 12,
                  marginTop: 24,
                }}
              >
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Anterior
                </Button>
                <span aria-live="polite">
                  Página {result.meta.current_page} de {result.meta.last_page}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= result.meta.last_page}
                  onClick={() => setPage(page + 1)}
                >
                  Seguinte
                </Button>
              </nav>
            )}
          </>
        ) : (
          <div className="empty-state listing-empty">
            <SlidersHorizontal />
            <h2>Não encontrámos resultados.</h2>
            <p>Experimente outro termo ou escolha uma categoria diferente.</p>
            <Button asChild variant="outline">
              <Link to="/products" search={{ q: "", category: "" }}>
                Limpar pesquisa
              </Link>
            </Button>
          </div>
        )}
        <DemoNote />
      </section>
    </Storefront>
  );
}
