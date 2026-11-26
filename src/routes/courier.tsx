import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { MapPin, Phone, Truck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, Storefront } from "@/components/marketplace/storefront";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatPrice } from "@/lib/marketplace-data";
import {
  PAYMENT_METHOD_LABEL,
  claimDelivery,
  confirmDelivery,
  deliveryStatusLabel,
  paymentStatusLabel,
  pickupStop,
  stopStatusLabel,
  toKwanzas,
  type CourierDelivery,
} from "@/lib/orders-api";
import { useCourierDeliveries } from "@/lib/orders-hooks";

export const Route = createFileRoute("/courier")({
  head: () => ({
    meta: [
      { title: "Área do entregador — Shego" },
      {
        name: "description",
        content: "Entregas disponíveis, recolhas e confirmação de entrega para entregadores Shego.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CourierPage,
});

const messageOf = (error: unknown) =>
  error instanceof ApiError
    ? (error.fieldErrors()["code"] ?? error.fieldErrors()["pickup"] ?? error.message)
    : "Ocorreu um erro inesperado.";

function CourierPage() {
  const auth = useAuth();
  const router = useRouter();
  const [scope, setScope] = useState<"available" | "mine">("available");
  const isCourier = auth.user?.role === "courier";
  const deliveries = useCourierDeliveries(scope, isCourier);

  useEffect(() => {
    if (auth.status === "guest") router.history.push("/login?redirect=%2Fcourier");
  }, [auth.status, router]);

  const crumbs = (
    <div className="page-topline">
      <Link to="/">Início</Link>
      <span>/</span>
      <span>Área do entregador</span>
    </div>
  );

  if (auth.status !== "authenticated") {
    return (
      <Storefront>
        <section className="page-shell site-container">
          {crumbs}
          <div className="loading-line" role="status">
            A carregar…
          </div>
        </section>
      </Storefront>
    );
  }

  if (!isCourier) {
    return (
      <Storefront>
        <section className="page-shell site-container">
          {crumbs}
          <EmptyState
            title="Esta área é para entregadores."
            description="A sua conta não tem o perfil de entregador. Contacte a Shego se quiser fazer entregas."
            action={
              <Button asChild variant="outline">
                <Link to="/account">A minha conta</Link>
              </Button>
            }
          />
        </section>
      </Storefront>
    );
  }

  const list = deliveries.data ?? [];

  return (
    <Storefront>
      <section className="page-shell site-container">
        {crumbs}
        <span className="eyebrow">Entregas</span>
        <h1 className="page-title">Área do entregador.</h1>
        <div className="courier-tabs" role="tablist" aria-label="Entregas">
          <Button
            role="tab"
            aria-selected={scope === "available"}
            variant={scope === "available" ? "default" : "outline"}
            onClick={() => setScope("available")}
          >
            Disponíveis
          </Button>
          <Button
            role="tab"
            aria-selected={scope === "mine"}
            variant={scope === "mine" ? "default" : "outline"}
            onClick={() => setScope("mine")}
          >
            As minhas
          </Button>
        </div>

        {deliveries.isPending ? (
          <div className="loading-line" role="status">
            A carregar entregas…
          </div>
        ) : deliveries.isError ? (
          <EmptyState
            title="Não foi possível carregar as entregas."
            description="Verifique a ligação e tente novamente."
            action={
              <Button variant="outline" onClick={() => void deliveries.refetch()}>
                Tentar de novo
              </Button>
            }
          />
        ) : list.length === 0 ? (
          <EmptyState
            title={
              scope === "available" ? "Não há entregas disponíveis." : "Não tem entregas em curso."
            }
            description="Esta lista actualiza-se sozinha."
          />
        ) : (
          <div className="courier-list">
            {list.map((delivery) => (
              <DeliveryCard
                key={delivery.number}
                delivery={delivery}
                onClaimed={() => setScope("mine")}
              />
            ))}
          </div>
        )}
      </section>
    </Storefront>
  );
}

function DeliveryCard({
  delivery,
  onClaimed,
}: {
  delivery: CourierDelivery;
  onClaimed: () => void;
}) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string>();
  const mine = delivery.status === "assigned" || delivery.status === "in_transit";
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["courier"] });

  const claim = useMutation({
    mutationFn: () => claimDelivery(delivery.number),
    onSuccess: async () => {
      await refresh();
      toast.success(`Entrega ${delivery.number} atribuída a si.`);
      onClaimed();
    },
    onError: (error) => {
      toast.error(messageOf(error));
      void refresh();
    },
  });
  const pickup = useMutation({
    mutationFn: (stopId: string) => pickupStop(delivery.number, stopId),
    onSuccess: refresh,
    onError: (error) => toast.error(messageOf(error)),
  });
  const confirm = useMutation({
    mutationFn: () => confirmDelivery(delivery.number, code),
    onSuccess: async () => {
      await refresh();
      toast.success("Entrega confirmada. Obrigado!");
    },
    onError: (error) => {
      setCodeError(messageOf(error));
      void refresh();
    },
  });

  const payment = delivery.payment;
  const toCollect =
    payment && payment.method === "cash_on_delivery" && payment.status === "pending";
  const destination = delivery.destination;

  function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCodeError(undefined);
    confirm.mutate();
  }

  return (
    <article className="courier-card">
      <header>
        <span>
          <Truck aria-hidden="true" /> <strong>{delivery.number}</strong>
        </span>
        <span className="status-pill" data-status={delivery.status}>
          {deliveryStatusLabel(delivery.status)}
        </span>
      </header>

      {payment && (
        <p className="courier-payment">
          {toCollect ? (
            <>
              Cobrar ao cliente: <strong>{formatPrice(toKwanzas(payment.amount))}</strong>
            </>
          ) : (
            <>
              {PAYMENT_METHOD_LABEL[payment.method]} · {paymentStatusLabel(payment.status)} ·{" "}
              {formatPrice(toKwanzas(payment.amount))}
            </>
          )}
        </p>
      )}

      <div className="courier-stops">
        <span className="eyebrow">Recolher em</span>
        {delivery.stops.map((stop) => (
          <div className="courier-stop" key={stop.id}>
            <div>
              <strong>{stop.store.name}</strong> <small>{stopStatusLabel(stop.status)}</small>
              <p>
                {stop.store.pickup_address ?? "Morada de recolha por indicar — contacte a loja."}
                {stop.store.pickup_reference ? ` (${stop.store.pickup_reference})` : ""}
              </p>
              {stop.store.phone && (
                <a href={`tel:${stop.store.phone}`}>
                  <Phone aria-hidden="true" /> {stop.store.phone}
                </a>
              )}
              <ul>
                {stop.items.map((item, index) => (
                  <li key={index}>
                    {item.quantity} × {item.name}
                  </li>
                ))}
              </ul>
            </div>
            {mine && stop.status === "pending" && (
              <Button
                size="sm"
                variant="outline"
                disabled={pickup.isPending}
                onClick={() => pickup.mutate(stop.id)}
              >
                Recolhido
              </Button>
            )}
          </div>
        ))}
      </div>

      <div className="courier-destination">
        <span className="eyebrow">Entregar em</span>
        {mine ? (
          <>
            <strong>{destination.recipient_name}</strong>
            <p>
              {destination.street}
              {destination.neighbourhood ? `, ${destination.neighbourhood}` : ""}
            </p>
            <p>
              {destination.municipality}, {destination.province}
              {destination.reference ? ` · Ref.: ${destination.reference}` : ""}
            </p>
            <div className="courier-links">
              {destination.phone && (
                <a href={`tel:${destination.phone}`}>
                  <Phone aria-hidden="true" /> {destination.phone}
                </a>
              )}
              {destination.latitude != null && destination.longitude != null && (
                <a
                  href={`https://www.google.com/maps?q=${destination.latitude},${destination.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MapPin aria-hidden="true" /> Abrir no mapa
                </a>
              )}
            </div>
          </>
        ) : (
          <p>
            {destination.municipality ? `${destination.municipality}, ` : ""}
            {destination.province}
          </p>
        )}
      </div>

      {delivery.status === "awaiting_courier" && (
        <Button onClick={() => claim.mutate()} disabled={claim.isPending}>
          {claim.isPending ? "A aceitar…" : "Aceitar entrega"}
        </Button>
      )}

      {delivery.status === "in_transit" && (
        <form className="courier-confirm" onSubmit={submitCode} noValidate>
          <label htmlFor={`code-${delivery.number}`}>Código de entrega do cliente</label>
          <div className="form-actions-row">
            <Input
              id={`code-${delivery.number}`}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="6 dígitos"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
              disabled={delivery.locked}
              aria-invalid={codeError ? true : undefined}
            />
            <Button
              type="submit"
              disabled={code.length !== 6 || confirm.isPending || delivery.locked}
            >
              {confirm.isPending ? "A confirmar…" : "Confirmar entrega"}
            </Button>
          </div>
          {codeError && (
            <p className="field-error" role="alert">
              {codeError}
            </p>
          )}
          {delivery.locked ? (
            <p className="field-error">Entrega bloqueada. Contacte o suporte da Shego.</p>
          ) : (
            delivery.attempts_left < 5 && (
              <p className="field-hint">Tentativas restantes: {delivery.attempts_left}</p>
            )
          )}
        </form>
      )}
      {delivery.status === "assigned" && (
        <p className="field-hint">
          Marque cada loja como "Recolhido" para poder confirmar a entrega.
        </p>
      )}
    </article>
  );
}
