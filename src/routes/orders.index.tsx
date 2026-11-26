import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { PackageCheck } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState, Storefront } from "@/components/marketplace/storefront";
import { useAuth } from "@/lib/auth";
import { formatPrice } from "@/lib/marketplace-data";
import { deliveryStatusLabel, orderStatusLabel, toKwanzas } from "@/lib/orders-api";
import { useOrders } from "@/lib/orders-hooks";

export const Route = createFileRoute("/orders/")({
  head: () => ({
    meta: [
      { title: "As minhas encomendas — Shego" },
      {
        name: "description",
        content: "Acompanhe as suas encomendas e os códigos de entrega na Shego.",
      },
      { property: "og:title", content: "As minhas encomendas — Shego" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OrdersPage,
});

function OrdersPage() {
  const auth = useAuth();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const orders = useOrders(page, auth.status === "authenticated");

  useEffect(() => {
    if (auth.status === "guest") router.history.push("/login?redirect=%2Forders");
  }, [auth.status, router]);

  const result = orders.data;

  return (
    <Storefront>
      <section className="page-shell site-container">
        <div className="page-topline">
          <Link to="/">Início</Link>
          <span>/</span>
          <Link to="/account">A minha conta</Link>
          <span>/</span>
          <span>Encomendas</span>
        </div>
        <span className="eyebrow">Acompanhe as suas compras</span>
        <h1 className="page-title">As minhas encomendas.</h1>

        {auth.status !== "authenticated" || orders.isPending ? (
          <div className="loading-line" role="status">
            A carregar as suas encomendas…
          </div>
        ) : orders.isError && !result ? (
          <EmptyState
            title="Não foi possível carregar as encomendas."
            description="Verifique a ligação e tente novamente."
            action={
              <Button variant="outline" onClick={() => void orders.refetch()}>
                Tentar de novo
              </Button>
            }
          />
        ) : result && result.data.length > 0 ? (
          <>
            <div className="order-list">
              {result.data.map((order) => (
                <Link
                  className="order-row"
                  key={order.number}
                  to="/orders/$number"
                  params={{ number: order.number }}
                >
                  <PackageCheck aria-hidden="true" />
                  <span className="order-row-main">
                    <strong>{order.number}</strong>
                    <small>
                      {new Date(order.placed_at).toLocaleDateString("pt-AO")} ·{" "}
                      {order.stores.reduce(
                        (sum, store) => sum + store.items.reduce((n, item) => n + item.quantity, 0),
                        0,
                      )}{" "}
                      artigos
                    </small>
                  </span>
                  <span className="status-pill" data-status={order.status}>
                    {order.delivery && order.status === "placed"
                      ? deliveryStatusLabel(order.delivery.status)
                      : orderStatusLabel(order.status)}
                  </span>
                  <strong>{formatPrice(toKwanzas(order.total))}</strong>
                </Link>
              ))}
            </div>
            {result.meta.last_page > 1 && (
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
          <EmptyState
            title="Ainda não tem encomendas."
            description="Quando fizer a sua primeira compra, acompanha-a aqui."
            action={
              <Button asChild>
                <Link to="/products" search={{ q: "", category: "" }}>
                  Explorar produtos
                </Link>
              </Button>
            }
          />
        )}
      </section>
    </Storefront>
  );
}
