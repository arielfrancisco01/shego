import { useMemo, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DemoNote, ProductGrid, Storefront } from "@/components/marketplace/storefront";
import { ProductGridSkeleton } from "@/components/marketplace/catalog-ui";
import { isNotFound, productQuery, toProduct, useRelatedProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/marketplace-data";
import { useMarketplace } from "@/lib/marketplace-store";

export const Route = createFileRoute("/products/$productId")({
  // Corre no servidor (SSR) e nas navegações: o HTML e as meta tags já trazem o produto real.
  loader: async ({ params, context }) => {
    try {
      return await context.queryClient.ensureQueryData(productQuery(params.productId));
    } catch (error) {
      if (isNotFound(error)) throw notFound();
      throw error;
    }
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name ?? "Produto"} — Shego` },
      {
        name: "description",
        content: loaderData?.description ?? "Descubra produtos no marketplace Shego.",
      },
      { property: "og:title", content: `${loaderData?.name ?? "Produto"} — Shego` },
      {
        property: "og:description",
        content: loaderData?.description ?? "Descubra produtos no marketplace Shego.",
      },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProductDetailPage,
});

function ProductDetailPage() {
  const apiProduct = Route.useLoaderData();
  const product = useMemo(() => toProduct(apiProduct), [apiProduct]);
  const { addToCart, favorites, toggleFavorite } = useMarketplace();
  const [quantity, setQuantity] = useState(1);
  const favorite = favorites.includes(product.id);
  const related = useRelatedProducts(apiProduct.slug);
  const relatedProducts = (related.data ?? []).map(toProduct);

  function addToBag() {
    addToCart(product.id, quantity);
    toast.success(`${product.name} adicionado à sacola`);
  }

  return (
    <Storefront>
      <div className="page-shell site-container">
        <div className="page-topline">
          <Link to="/">Início</Link>
          <span>/</span>
          <Link to="/products" search={{ q: "", category: product.category }}>
            {product.category}
          </Link>
          <span>/</span>
          <span>{product.name}</span>
        </div>
        <section className="product-detail">
          <div className="detail-image-wrap">
            <img src={product.image} alt={product.name} width={1024} height={1024} />
            {product.oldPrice && (
              <span className="discount-tag">
                −{Math.round((1 - product.price / product.oldPrice) * 100)}%
              </span>
            )}
          </div>
          <div className="detail-info">
            <span className="eyebrow">{product.category}</span>
            <h1 className="page-title">{product.name}</h1>
            <p className="detail-seller">
              Vendido por <strong>{product.seller}</strong>
            </p>
            <div className="detail-rating">
              <span>★</span> {product.rating.toFixed(1)}{" "}
              <span className="rating-reviews">
                · {product.reviews} avaliações · {product.sold} vendidos
              </span>
            </div>
            <div className="detail-price-row">
              <strong>{formatPrice(product.price)}</strong>
              {product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}
            </div>
            <p className="detail-description">{product.description}</p>
            <div className="detail-option">
              <span>Cor / modelo</span>
              <Button variant="outline" size="sm" aria-pressed="true">
                {product.color}
              </Button>
            </div>
            <div className="detail-stock">
              <span className="stock-dot" />
              {product.stock < 8
                ? `Restam ${product.stock} unidades`
                : `${product.stock} unidades disponíveis`}
            </div>
            <div className="detail-option">
              <span>Quantidade</span>
              <div className="quantity-control">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Diminuir quantidade"
                  onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                >
                  <Minus />
                </Button>
                <span aria-live="polite">{quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Aumentar quantidade"
                  onClick={() => setQuantity((current) => Math.min(10, current + 1))}
                >
                  <Plus />
                </Button>
              </div>
            </div>
            <div className="detail-actions">
              <Button onClick={addToBag} size="lg">
                <ShoppingBag /> Adicionar à sacola
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label={favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
                aria-pressed={favorite}
                onClick={() => toggleFavorite(product.id)}
              >
                <Heart fill={favorite ? "currentColor" : "none"} />
              </Button>
            </div>
            <div className="delivery-info">
              <Truck />
              <span>
                <strong>Entrega local</strong>
                <small>Prazo e custo combinados com a loja.</small>
              </span>
            </div>
            <div className="delivery-info">
              <ShieldCheck />
              <span>
                <strong>Compra de demonstração</strong>
                <small>Não é processado qualquer pagamento.</small>
              </span>
            </div>
          </div>
        </section>
        <DemoNote />
        <section className="buyer-reviews">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Opiniões de exemplo</span>
              <h2>O que dizem os compradores.</h2>
              <p>Comentários ilustrativos para esta demonstração da Shego.</p>
            </div>
            <span className="review-average">
              ★ {product.rating.toFixed(1)} <small>({product.reviews})</small>
            </span>
          </div>
          <div className="review-grid">
            <article className="review-item">
              <div>
                <strong>Cliente Shego</strong>
                <span>★★★★★</span>
              </div>
              <p>Gostei da qualidade e do cuidado com os detalhes. Exatamente o que procurava.</p>
              <small>Avaliação demonstrativa</small>
            </article>
            <article className="review-item">
              <div>
                <strong>Comprador da comunidade</strong>
                <span>★★★★★</span>
              </div>
              <p>Boa experiência e um produto versátil para usar no dia a dia.</p>
              <small>Avaliação demonstrativa</small>
            </article>
          </div>
        </section>
        <section className="related-products">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Talvez também goste</span>
              <h2>Mais para descobrir.</h2>
            </div>
            <Button asChild variant="link" className="section-link">
              <Link to="/products" search={{ q: "", category: product.category }}>
                Ver categoria <ArrowRight />
              </Link>
            </Button>
          </div>
          {related.isPending ? (
            <ProductGridSkeleton count={4} />
          ) : relatedProducts.length ? (
            <ProductGrid items={relatedProducts} />
          ) : null}
        </section>
      </div>
    </Storefront>
  );
}
