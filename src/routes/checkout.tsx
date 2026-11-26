import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, MailWarning, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState, Storefront } from "@/components/marketplace/storefront";
import { FormMessage } from "@/components/marketplace/auth-ui";
import {
  AddressCardText,
  AddressFields,
  emptyAddress,
  toAddressInput,
  type AddressFormValues,
} from "@/components/marketplace/address-ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatPrice } from "@/lib/marketplace-data";
import { useMarketplace } from "@/lib/marketplace-store";
import {
  PAYMENT_METHOD_LABEL,
  newIdempotencyKey,
  placeOrder,
  type CheckoutInput,
  type PaymentMethod,
} from "@/lib/orders-api";
import { ADDRESSES_KEY, ORDERS_KEY, useAddresses } from "@/lib/orders-hooks";
import { useCartLines } from "@/lib/shop-hooks";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Finalizar compra — Shego" },
      {
        name: "description",
        content:
          "Escolha a morada de entrega e o pagamento para finalizar a sua encomenda na Shego.",
      },
      { property: "og:title", content: "Finalizar compra — Shego" },
      {
        property: "og:description",
        content:
          "Escolha a morada de entrega e o pagamento para finalizar a sua encomenda na Shego.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CheckoutPage,
});

const PAYMENT_OPTIONS: { value: PaymentMethod; description: string }[] = [
  {
    value: "cash_on_delivery",
    description: "Paga em dinheiro ao entregador quando receber os produtos.",
  },
  {
    value: "bank_transfer",
    description: "Os dados para a transferência serão comunicados pela Shego.",
  },
];

function CheckoutPage() {
  const { cart, clearCart, ready } = useMarketplace();
  const auth = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { lines, subtotal, isPending } = useCartLines(cart);
  const addresses = useAddresses(auth.status === "authenticated");

  const [choice, setChoice] = useState<string | null>(null); // id de uma morada guardada, ou "new"
  const [values, setValues] = useState<AddressFormValues | null>(null);
  const [saveAddress, setSaveAddress] = useState(true);
  const [payment, setPayment] = useState<PaymentMethod>("cash_on_delivery");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const idempotencyKey = useRef(newIdempotencyKey());

  const saved = addresses.data ?? [];
  const form =
    values ??
    emptyAddress({ recipient_name: auth.user?.name ?? "", phone: auth.user?.phone ?? "" });

  // Morada por omissão: a preferida; sem moradas guardadas, uma nova.
  useEffect(() => {
    if (choice !== null || !addresses.data) return;
    setChoice(
      addresses.data.find((address) => address.is_default)?.id ?? addresses.data[0]?.id ?? "new",
    );
  }, [choice, addresses.data]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!choice) return;
    setSubmitting(true);
    setErrors({});
    setMessage(undefined);

    const input: CheckoutInput =
      choice === "new"
        ? { payment_method: payment, address: toAddressInput(form), save_address: saveAddress }
        : { payment_method: payment, address_id: choice };

    try {
      const order = await placeOrder(input, idempotencyKey.current);
      clearCart();
      void queryClient.invalidateQueries({ queryKey: ORDERS_KEY });
      void queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY });
      void queryClient.invalidateQueries({ queryKey: ["products"] }); // o stock mudou
      toast.success(`Encomenda ${order.number} recebida.`);
      router.history.push(`/orders/${order.number}`);
    } catch (error) {
      if (error instanceof ApiError) {
        const fields = error.fieldErrors();
        setErrors(fields);
        setMessage(
          fields["items"] ??
            fields["cart"] ??
            fields["address_id"] ??
            (error.status === 422 ? undefined : error.message),
        );
      } else {
        setMessage("Ocorreu um erro inesperado.");
      }
      setSubmitting(false);
    }
  }

  const crumbs = (
    <div className="page-topline">
      <Link to="/">Início</Link>
      <span>/</span>
      <Link to="/cart">Sacola</Link>
      <span>/</span>
      <span>Finalizar</span>
    </div>
  );

  if (auth.status === "loading" || !ready) {
    return (
      <Storefront>
        <section className="page-shell site-container">
          {crumbs}
          <div className="loading-line" role="status">
            A preparar a sua encomenda…
          </div>
        </section>
      </Storefront>
    );
  }

  if (auth.status === "guest") {
    return (
      <Storefront>
        <section className="page-shell site-container">
          {crumbs}
          <EmptyState
            title="Inicie sessão para finalizar a compra."
            description="Precisamos da sua conta para guardar a encomenda e lhe mostrar o código de entrega. A sua sacola fica guardada."
            action={
              <div className="form-actions-row">
                <Button asChild>
                  <Link to="/login" search={{ redirect: "/checkout" }}>
                    Entrar
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/register">Criar conta</Link>
                </Button>
              </div>
            }
          />
        </section>
      </Storefront>
    );
  }

  if (isPending) {
    return (
      <Storefront>
        <section className="page-shell site-container">
          {crumbs}
          <div className="loading-line" role="status">
            A preparar a sua encomenda…
          </div>
        </section>
      </Storefront>
    );
  }

  if (lines.length === 0) {
    return (
      <Storefront>
        <section className="page-shell site-container">
          {crumbs}
          <EmptyState
            title="A sacola está vazia."
            description="Adicione primeiro os produtos que gostaria de comprar."
            action={
              <Button asChild>
                <Link to="/products" search={{ q: "", category: "" }}>
                  Explorar produtos
                </Link>
              </Button>
            }
          />
        </section>
      </Storefront>
    );
  }

  const verified = auth.user?.email_verified ?? false;

  return (
    <Storefront>
      <section className="page-shell site-container">
        {crumbs}
        <span className="eyebrow">Quase lá</span>
        <h1 className="page-title">Finalizar encomenda.</h1>
        <p className="page-description">Escolha onde quer receber e como prefere pagar.</p>

        {!verified && (
          <div className="demo-note verification-banner" role="status">
            <MailWarning aria-hidden="true" />
            <span>
              Confirme o seu e-mail para poder finalizar a compra. Enviámos-lhe uma mensagem quando
              criou a conta.
            </span>
            <Button asChild variant="outline" size="sm">
              <Link to="/account">Reenviar na minha conta</Link>
            </Button>
          </div>
        )}

        <div className="checkout-layout">
          <form className="checkout-form" onSubmit={submit} noValidate>
            <FormMessage>{message}</FormMessage>

            <fieldset>
              <legend>
                <span>01</span> Entrega
              </legend>
              <div className="choice-list" role="radiogroup" aria-label="Morada de entrega">
                {saved.map((address) => (
                  <label
                    className="choice-card"
                    data-selected={choice === address.id}
                    key={address.id}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={choice === address.id}
                      onChange={() => setChoice(address.id)}
                    />
                    <AddressCardText address={address} />
                    {address.is_default && <span className="badge-default">Preferida</span>}
                  </label>
                ))}
                <label className="choice-card" data-selected={choice === "new"}>
                  <input
                    type="radio"
                    name="address"
                    checked={choice === "new"}
                    onChange={() => setChoice("new")}
                  />
                  <span className="choice-text">
                    <strong>
                      {saved.length ? "Usar outra morada" : "Indicar a morada de entrega"}
                    </strong>
                    <small>Pode também usar a sua localização actual.</small>
                  </span>
                </label>
              </div>

              {choice === "new" && (
                <div className="new-address">
                  <AddressFields
                    prefix="checkout"
                    values={form}
                    onChange={setValues}
                    errors={errors}
                    errorPrefix="address."
                  />
                  <label className="auth-check">
                    <input
                      type="checkbox"
                      checked={saveAddress}
                      onChange={(event) => setSaveAddress(event.target.checked)}
                    />
                    Guardar esta morada na minha conta
                  </label>
                </div>
              )}
              <p className="checkout-helper">
                A entrega é feita por um entregador parceiro; o custo é combinado com ele.
              </p>
            </fieldset>

            <fieldset>
              <legend>
                <span>02</span> Pagamento
              </legend>
              <div className="choice-list" role="radiogroup" aria-label="Forma de pagamento">
                {PAYMENT_OPTIONS.map((option) => (
                  <label
                    className="choice-card"
                    data-selected={payment === option.value}
                    key={option.value}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={payment === option.value}
                      onChange={() => setPayment(option.value)}
                    />
                    <span className="choice-text">
                      <strong>{PAYMENT_METHOD_LABEL[option.value]}</strong>
                      <small>{option.description}</small>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="payment-demo">
              <ShieldCheck />
              <div>
                <strong>O seu código de entrega</strong>
                <span>
                  Depois de confirmar, recebe um código de 6 dígitos. Só o deve dar ao entregador
                  quando receber os produtos.
                </span>
              </div>
            </div>

            <div className="checkout-form-actions">
              <Button type="button" variant="ghost" asChild>
                <Link to="/cart">
                  <ArrowLeft /> Voltar à sacola
                </Link>
              </Button>
              <Button type="submit" disabled={submitting || !verified || !choice}>
                {submitting ? "A confirmar…" : "Confirmar encomenda"} <ArrowRight />
              </Button>
            </div>
          </form>

          <aside className="order-summary checkout-summary">
            <span className="eyebrow">A sua encomenda</span>
            {lines.map(({ product, quantity }) => (
              <div className="checkout-item" key={product.id}>
                <img src={product.image} alt="" width={1024} height={1024} />
                <span>
                  {product.name} <b>× {quantity}</b>
                </span>
                <strong>{formatPrice(product.price * quantity)}</strong>
              </div>
            ))}
            <div>
              <span>Subtotal</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <div>
              <span>Entrega</span>
              <span>A combinar</span>
            </div>
            <div className="order-total">
              <strong>Total</strong>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <p>Os preços e o stock são confirmados no momento da encomenda.</p>
          </aside>
        </div>
      </section>
    </Storefront>
  );
}
