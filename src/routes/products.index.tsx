import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownWideNarrow, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DemoNote, ProductGrid, Storefront } from "@/components/marketplace/storefront";
import { categories, products } from "@/lib/marketplace-data";

export const Route = createFileRoute("/products/")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
    category: typeof search["category"] === "string" ? search["category"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Explorar produtos — Shego" },
      { name: "description", content: "Explore moda, tecnologia, acessórios e mais no marketplace Shego." },
      { property: "og:title", content: "Explorar produtos — Shego" },
      { property: "og:description", content: "Descubra produtos de lojas independentes no marketplace Shego." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProductListingPage,
});

function ProductListingPage() {
  const { q, category } = Route.useSearch();
  const [sort, setSort] = useState("featured");
  const [ratingOnly, setRatingOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [minimumPrice, setMinimumPrice] = useState("");
  const [maximumPrice, setMaximumPrice] = useState("");
  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      const matchesText = `${product.name} ${product.category} ${product.seller}`.toLowerCase().includes(q.toLowerCase());
      return matchesText && (!category || product.category === category)
        && (!minimumPrice || product.price >= Number(minimumPrice))
        && (!maximumPrice || product.price <= Number(maximumPrice));
    });
    if (ratingOnly) result = result.filter((product) => product.rating >= 4.7);
    if (onSaleOnly) result = result.filter((product) => Boolean(product.oldPrice));
    if (sort === "newest") result = [...result].reverse();
    if (sort === "price-low") result = [...result].sort((a, b) => a.price - b.price);
    if (sort === "price-high") result = [...result].sort((a, b) => b.price - a.price);
    if (sort === "popular") result = [...result].sort((a, b) => b.sold - a.sold);
    if (sort === "rating") result = [...result].sort((a, b) => b.rating - a.rating);
    return result;
  }, [q, category, ratingOnly, onSaleOnly, sort, minimumPrice, maximumPrice]);

  return (
    <Storefront>
      <section className="page-shell site-container">
        <div className="page-topline"><Link to="/">Início</Link><span>/</span><span>Explorar</span></div>
        <div className="listing-heading-row">
          <div>
            <span className="eyebrow">Uma boa descoberta começa aqui</span>
            <h1 className="page-title">{category || "Explore a Shego"}</h1>
            <p className="page-description">{q ? `Resultados para “${q}”` : "Escolhas independentes, reunidas num só lugar."}</p>
          </div>
          <span className="listing-count">{filteredProducts.length} produtos</span>
        </div>
        <div className="listing-categories" aria-label="Filtrar por categoria">
          <Link to="/products" search={{ q, category: "" }} data-active={!category}>Tudo</Link>
          {categories.map((item) => (
            <Link key={item.name} to="/products" search={{ q, category: item.name }} data-active={category === item.name}>
              {item.name}
            </Link>
          ))}
        </div>
        <div className="listing-toolbar">
          <div className="filter-actions">
            <Button variant={ratingOnly ? "default" : "outline"} size="sm" onClick={() => setRatingOnly(!ratingOnly)} aria-pressed={ratingOnly}>
              <SlidersHorizontal /> 4,7+ estrelas
            </Button>
            <Button variant={onSaleOnly ? "default" : "outline"} size="sm" onClick={() => setOnSaleOnly(!onSaleOnly)} aria-pressed={onSaleOnly}>
              Em promoção
            </Button>
          </div>
          <div className="price-filter" role="group" aria-label="Filtrar por intervalo de preço">
            <Input type="number" min="0" aria-label="Preço mínimo em Kwanzas" placeholder="Mín. Kz" value={minimumPrice} onChange={(event) => setMinimumPrice(event.target.value)} />
            <span aria-hidden="true">—</span>
            <Input type="number" min="0" aria-label="Preço máximo em Kwanzas" placeholder="Máx. Kz" value={maximumPrice} onChange={(event) => setMaximumPrice(event.target.value)} />
          </div>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="sort-trigger" aria-label="Ordenar produtos">
              <ArrowDownWideNarrow /><SelectValue placeholder="Ordenar por" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="featured">Em destaque</SelectItem>
              <SelectItem value="newest">Mais recentes</SelectItem>
              <SelectItem value="popular">Mais vendidos</SelectItem>
              <SelectItem value="rating">Melhor avaliação</SelectItem>
              <SelectItem value="price-low">Menor preço</SelectItem>
              <SelectItem value="price-high">Maior preço</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {filteredProducts.length ? (
          <ProductGrid items={filteredProducts} />
        ) : (
          <div className="empty-state listing-empty">
            <SlidersHorizontal />
            <h2>Não encontrámos resultados.</h2>
            <p>Experimente outro termo ou escolha uma categoria diferente.</p>
            <Button asChild variant="outline"><Link to="/products" search={{ q: "", category: "" }}>Limpar pesquisa</Link></Button>
          </div>
        )}
        <DemoNote />
      </section>
    </Storefront>
  );
}