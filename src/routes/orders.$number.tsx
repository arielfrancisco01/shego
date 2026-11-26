import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState, Storefront } from "@/components/marketplace/storefront";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatPrice } from "@/lib/marketplace-data";
import {
  PAYMENT_METHOD_LABEL,
  cancelOrder,
  deliveryStatusLabel,
  orderStatusLabel,
  paymentStatusLabel,
  stopStatusLabel,
  toKwanzas,
} from "@/lib/orders-api";
import { ORDERS_KEY, useOrder } from "@/lib/orders-hooks";

export const Route = createFileRoute("/orders/$number")({
  head: ({ params }) => ({
    meta: [
      { title: `Encomenda ${params.number} — Shego` },
      { name: "description", content: "Detalhes e estado da sua encomenda na Shego." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderPage,
});

function OrderPage() {
  const { number } = Route.useParams();
  const auth = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const order = useOrder(number, auth.status === "authenticated");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (auth.status === "guest")
      router.history.push(`/login?redirect=${encodeURIComponent(`/orders/${number}`)}`);
  }, [auth.status, number, router]);

  const cancel = useMutation({
    mutationFn: () => cancelOrder(number),
    onSuccess: (updated) => {
      queryClient.setQueryData([...ORDERS_KEY, "detail", number], updated);
      void queryClient.invalidateQueries({ queryKey: ORDERS_KEY });
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      setConfirming(false);
      toast.success("Encomenda cancelada.");
    },
    onError: (error) =>
      toast.error(
        error instanceof ApiError
          ? (error.fieldErrors()["order"] ?? error.message)
          : "Não foi possível cancelar.",
      ),
  });

  const crumbs = (
    <div className="page-topline">
      <Link to="/">Início</Link>
      <span>/</span>
      <Link to="/orders">Encomendas</Link>
      <span>/</span>
      <span>{number}</span>
    </div>
  );

  if (auth.status !== "authenticated" || order.isPending) {
    return (
      <Storefront>
        <section className="page-shell site-container">
          {crumbs}
          <div className="loading-line" role="status">
            A carregar a encomenda…
          </div>
        </section>
      </Storefront>
    );
  }

  if (order.isError || !order.data) {
    const notFound = order.error instanceof ApiError && order.error.status === 404;
    return (
      <Storefront>
        <section className="page-shell site-container">
          {crumbs}
          <EmptyState
            title={
              notFound ? "Encomenda não encontrada." : "Não foi possível carregar a encomenda."
            }
            description={
              notFound
                ? "Confirme o número ou veja a lista das suas encomendas."
                : "Verifique a ligação e tente novamente."
            }
            action={
              <Button asChild variant="outline">
                <Link to="/orders">Ver as minhas encomendas</Link>
              </Button>
            }
          />
        </section>
      </Storefront>
    );
  }

  const data = order.data;
  const address = data.shipping_address;

  return (
    <Storefront>
      <section className="page-shell site-container">
        {crumbs}
        <span className="eyebrow">Encomenda</span>
        <h1 className="page-title">{data.number}</h1>
        <p className="page-description">
          Feita a {new Date(data.placed_at).toLocaleDateString("pt-AO")} ·{" "}
          <span className="status-pill" data-status={data.status}>
            {data.delivery && data.status === "placed"
              ? deliveryStatusLabel(data.delivery.status)
              : orderStatusLabel(data.status)}
          </span>
        </p>

        {data.delivery?.code && (
          <div className="order-code-box" role="note">
            <KeyRound aria-hidden="true" />
            <div>
              <span className="eyebrow">O seu código de entrega</span>
              <strong aria-label={`Código ${data.delivery.code.split("").join(" ")}`}>
                {data.delivery.code}
              </strong>
              <p>
                Dê este código ao entregador <b>só quando receber os produtos</b>. É a sua
                assinatura: confirma que a entrega foi feita. Não o partilhe antes.
              </p>
            </div>
          </div>
        )}

        <div className="checkout-layout">
          <div className="order-detail">
            {data.stores.map((store) => (
              <section className="account-panel" key={store.id}>
                <div className="account-panel-heading">
                  <div>
                    <span className="eyebrow">{stopStatusLabel(store.status)}</span>
                    <h2>{store.store.name}</h2>
                  </div>
                  <strong>{formatPrice(toKwanzas(store.subtotal))}</strong>
                </div>
                <div className="order-lines">
                  {store.items.map((item) => (
                    <div key={`${store.id}-${item.sku}`}>
                      <Link to="/products/$productId" params={{ productId: item.product }}>
                        {item.name}
                      </Link>
                      <span>× {item.quantity}</span>
                      <strong>{formatPrice(toKwanzas(item.line_total))}</strong>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <aside className="order-summary checkout-summary">
            <span className="eyebrow">Resumo</span>
            <div>
              <span>Subtotal</span>
              <strong>{formatPrice(toKwanzas(data.subtotal))}</strong>
            </div>
            <div>
              <span>Entrega</span>
              <span>Combinada com o entregador</span>
            </div>
            <div className="order-total">
              <strong>Total</strong>
              <strong>{formatPrice(toKwanzas(data.total))}</strong>
            </div>
            {data.payment && (
              <div>
                <span>Pagamento</span>
                <span>
                  {PAYMENT_METHOD_LABEL[data.payment.method]} ·{" "}
                  {paymentStatusLabel(data.payment.status)}
                </span>
              </div>
            )}
            <div className="order-address">
              <span className="eyebrow">Entregar a</span>
              <strong>{address.recipient_name}</strong>
              <span>
                {address.street}
                {address.neighbourhood ? `, ${address.neighbourhood}` : ""}
              </span>
              <span>
                {address.municipality}, {address.province}
              </span>
              {address.reference && <span>Ref.: {address.reference}</span>}
              <span>{address.phone}</span>
            </div>
            {data.can_cancel &&
              (confirming ? (
                <div className="form-actions-row">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => cancel.mutate()}
                    disabled={cancel.isPending}
                  >
                    {cancel.isPending ? "A cancelar…" : "Sim, cancelar"}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
                    Não
                  </Button>
                </div>
              ) : (
                <Button variant="outline" onClick={() => setConfirming(true)}>
                  Cancelar encomenda
                </Button>
              ))}
          </aside>
        </div>
      </section>
    </Storefront>
  );
}
