import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState, Storefront } from "@/components/marketplace/storefront";
import { formatPrice } from "@/lib/marketplace-data";
import { useMarketplace } from "@/lib/marketplace-store";
import { useCartLines } from "@/lib/shop-hooks";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Finalizar compra — Shego" },
      {
        name: "description",
        content: "Prepare os dados da sua encomenda de demonstração na Shego.",
      },
      { property: "og:title", content: "Finalizar compra — Shego" },
      {
        property: "og:description",
        content: "Prepare os dados da sua encomenda de demonstração na Shego.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { cart } = useMarketplace();
  const [step, setStep] = useState<"form" | "done">("form");
  const { lines, subtotal: total, isPending } = useCartLines(cart);

  function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStep("done");
  }

  return (
    <Storefront>
      <section className="page-shell site-container">
        <div className="page-topline">
          <Link to="/">Início</Link>
          <span>/</span>
          <Link to="/cart">Sacola</Link>
          <span>/</span>
          <span>Finalizar</span>
        </div>
        {step === "done" ? (
          <div className="checkout-success">
            <span className="success-mark">✓</span>
            <span className="eyebrow">Pedido demonstrativo</span>
            <h1 className="page-title">Tudo pronto para a próxima etapa.</h1>
            <p>
              Os seus dados não foram enviados e nenhum pagamento foi efetuado. Esta experiência é
              apenas uma demonstração da Shego.
            </p>
            <Button asChild>
              <Link to="/products" search={{ q: "", category: "" }}>
                Continuar a descobrir <ArrowRight />
              </Link>
            </Button>
          </div>
        ) : isPending ? (
          <div className="loading-line" role="status">
            A preparar a sua encomenda…
          </div>
        ) : lines.length === 0 ? (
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
        ) : (
          <>
            <span className="eyebrow">Quase lá</span>
            <h1 className="page-title">Finalizar encomenda.</h1>
            <p className="page-description">
              Uma prévia do próximo passo, sem pagamentos nem dados guardados.
            </p>
            <div className="checkout-layout">
              <form className="checkout-form" onSubmit={submitOrder}>
                <fieldset>
                  <legend>
                    <span>01</span> Os seus dados
                  </legend>
                  <div className="form-field">
                    <Label htmlFor="checkout-name">Nome completo</Label>
                    <Input
                      id="checkout-name"
                      required
                      autoComplete="name"
                      placeholder="Como gostaria de ser chamado?"
                    />
                  </div>
                  <div className="form-two-columns">
                    <div className="form-field">
                      <Label htmlFor="checkout-email">E-mail</Label>
                      <Input
                        id="checkout-email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="nome@exemplo.com"
                      />
                    </div>
                    <div className="form-field">
                      <Label htmlFor="checkout-phone">Telefone</Label>
                      <Input
                        id="checkout-phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        placeholder="+244 9xx xxx xxx"
                      />
                    </div>
                  </div>
                </fieldset>
                <fieldset>
                  <legend>
                    <span>02</span> Entrega
                  </legend>
                  <div className="form-field">
                    <Label htmlFor="checkout-address">Endereço</Label>
                    <Input
                      id="checkout-address"
                      required
                      autoComplete="street-address"
                      placeholder="Rua, bairro e referência"
                    />
                  </div>
                  <div className="form-two-columns">
                    <div className="form-field">
                      <Label htmlFor="checkout-city">Cidade</Label>
                      <Input id="checkout-city" required defaultValue="Luanda" />
                    </div>
                    <div className="form-field">
                      <Label htmlFor="checkout-province">Província</Label>
                      <Input id="checkout-province" required defaultValue="Luanda" />
                    </div>
                  </div>
                  <p className="checkout-helper">
                    A modalidade e o custo de entrega são combinados com a loja.
                  </p>
                </fieldset>
                <fieldset>
                  <legend>
                    <span>03</span> Pagamento
                  </legend>
                  <div className="payment-demo">
                    <ShieldCheck />
                    <div>
                      <strong>Definido com a loja</strong>
                      <span>As opções disponíveis serão confirmadas mais tarde.</span>
                    </div>
                  </div>
                </fieldset>
                <div className="checkout-form-actions">
                  <Button type="button" variant="ghost" asChild>
                    <Link to="/cart">
                      <ArrowLeft /> Voltar à sacola
                    </Link>
                  </Button>
                  <Button type="submit">
                    Pré-visualizar pedido <ArrowRight />
                  </Button>
                </div>
              </form>
              <aside className="order-summary checkout-summary">
                <span className="eyebrow">A sua encomenda</span>
                {lines.map(
                  ({ product, quantity }) =>
                    product && (
                      <div className="checkout-item" key={product.id}>
                        <img src={product.image} alt="" width={1024} height={1024} />
                        <span>
                          {product.name} <b>× {quantity}</b>
                        </span>
                        <strong>{formatPrice(product.price * quantity)}</strong>
                      </div>
                    ),
                )}
                <div>
                  <span>Subtotal</span>
                  <strong>{formatPrice(total)}</strong>
                </div>
                <div>
                  <span>Entrega</span>
                  <span>A combinar</span>
                </div>
                <div className="order-total">
                  <strong>Total estimado</strong>
                  <strong>{formatPrice(total)}</strong>
                </div>
                <p className="checkout-demo-warning">
                  Os dados do formulário são apenas para demonstração.
                </p>
              </aside>
            </div>
          </>
        )}
      </section>
    </Storefront>
  );
}
