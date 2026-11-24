import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoNote, EmptyState, Storefront } from "@/components/marketplace/storefront";
import { formatPrice } from "@/lib/marketplace-data";
import { useMarketplace } from "@/lib/marketplace-store";
import { useCartLines } from "@/lib/shop-hooks";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "A sua sacola — Shego" },
      { name: "description", content: "Reveja os produtos escolhidos na sua sacola Shego." },
      { property: "og:title", content: "A sua sacola — Shego" },
      { property: "og:description", content: "Produtos escolhidos no marketplace Shego." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { cart, ready, updateQuantity, removeFromCart } = useMarketplace();
  const { lines, subtotal, isPending } = useCartLines(cart);

  return (
    <Storefront>
      <section className="page-shell site-container">
        <div className="page-topline">
          <Link to="/">Início</Link>
          <span>/</span>
          <span>A sua sacola</span>
        </div>
        <span className="eyebrow">As suas escolhas</span>
        <h1 className="page-title">
          A sua sacola<span className="title-count">{ready ? lines.length : "…"}</span>
        </h1>
        <p className="page-description">Reveja os seus favoritos antes de continuar.</p>
        {!ready || isPending ? (
          <div className="loading-line" role="status">
            A preparar a sua sacola…
          </div>
        ) : lines.length === 0 ? (
          <EmptyState
            title="A sua sacola está à espera."
            description="Explore lojas independentes e guarde aqui as suas próximas descobertas."
            action={
              <Button asChild>
                <Link to="/products" search={{ q: "", category: "" }}>
                  Explorar produtos <ArrowRight />
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="cart-layout">
            <div className="cart-items">
              {lines.map(
                ({ product, quantity }) =>
                  product && (
                    <article className="cart-line" key={product.id}>
                      <Link
                        to="/products/$productId"
                        params={{ productId: product.id }}
                        className="cart-image"
                      >
                        <img src={product.image} alt={product.name} width={1024} height={1024} />
                      </Link>
                      <div className="cart-line-main">
                        <span className="product-seller">{product.seller}</span>
                        <Link
                          to="/products/$productId"
                          params={{ productId: product.id }}
                          className="product-name"
                        >
                          {product.name}
                        </Link>
                        <span className="cart-variant">{product.color}</span>
                        <div className="quantity-control">
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={`Diminuir ${product.name}`}
                            onClick={() => updateQuantity(product.id, quantity - 1)}
                          >
                            <Minus />
                          </Button>
                          <span>{quantity}</span>
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={`Aumentar ${product.name}`}
                            onClick={() => updateQuantity(product.id, quantity + 1)}
                          >
                            <Plus />
                          </Button>
                        </div>
                      </div>
                      <div className="cart-line-end">
                        <strong>{formatPrice(product.price * quantity)}</strong>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Remover ${product.name}`}
                          onClick={() => removeFromCart(product.id)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </article>
                  ),
              )}
            </div>
            <aside className="order-summary">
              <span className="eyebrow">Resumo da encomenda</span>
              <div>
                <span>Subtotal</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>
              <div>
                <span>Entrega</span>
                <span>A combinar</span>
              </div>
              <div className="order-total">
                <strong>Total estimado</strong>
                <strong>{formatPrice(subtotal)}</strong>
              </div>
              <Button asChild className="checkout-button">
                <Link to="/checkout">
                  Continuar para finalizar <ArrowRight />
                </Link>
              </Button>
              <p>O custo e o prazo de entrega serão confirmados com a loja.</p>
            </aside>
          </div>
        )}
        <DemoNote />
      </section>
    </Storefront>
  );
}
