import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import {
  ArrowRight,
  Heart,
  MailWarning,
  MapPin,
  PackageCheck,
  Settings2,
  Truck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DemoNote, Storefront } from "@/components/marketplace/storefront";
import { Field, FormMessage } from "@/components/marketplace/auth-ui";
import { AddressesPanel } from "@/components/marketplace/address-ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatPrice } from "@/lib/marketplace-data";
import { useMarketplace } from "@/lib/marketplace-store";
import { deliveryStatusLabel, orderStatusLabel, toKwanzas } from "@/lib/orders-api";
import { useAddresses, useOrders } from "@/lib/orders-hooks";
import { useFavoriteProducts } from "@/lib/shop-hooks";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "A minha conta — Shego" },
      {
        name: "description",
        content: "Gira o seu perfil, a password e os itens guardados na Shego.",
      },
      { property: "og:title", content: "A minha conta — Shego" },
      {
        property: "og:description",
        content: "Gira o seu perfil, a password e os itens guardados na Shego.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { favorites, ready } = useMarketplace();
  const auth = useAuth();
  const router = useRouter();
  const { saved: savedProducts } = useFavoriteProducts(favorites);
  const orders = useOrders(1, auth.status === "authenticated");
  const addresses = useAddresses(auth.status === "authenticated");
  const user = auth.user;

  // Esta página exige sessão: visitantes são enviados para o login.
  useEffect(() => {
    if (auth.status === "guest") router.history.push("/login?redirect=%2Faccount");
  }, [auth.status, router]);

  if (!user) {
    return (
      <Storefront>
        <section className="page-shell site-container">
          <div className="page-topline">
            <Link to="/">Início</Link>
            <span>/</span>
            <span>A minha conta</span>
          </div>
          <p className="page-description">
            {auth.status === "loading"
              ? "A carregar a sua conta…"
              : "A redireccionar para o login…"}
          </p>
        </section>
      </Storefront>
    );
  }

  return (
    <Storefront>
      <section className="page-shell site-container">
        <div className="page-topline">
          <Link to="/">Início</Link>
          <span>/</span>
          <span>A minha conta</span>
        </div>
        <span className="eyebrow">O seu espaço</span>
        <h1 className="page-title">Olá, {user.name.split(" ")[0]}.</h1>
        <p className="page-description">
          Um espaço para gerir o seu perfil e acompanhar as suas escolhas na Shego.
        </p>
        {!user.email_verified && <VerificationBanner />}
        <div className="account-layout">
          <nav className="account-nav" aria-label="Área pessoal">
            <Link to="/account" data-active="true">
              <UserRound /> Visão geral
            </Link>
            <Link to="/favorites">
              <Heart /> Lista de desejos <span>{ready ? favorites.length : "…"}</span>
            </Link>
            <Link to="/orders">
              <PackageCheck /> Encomendas
            </Link>
            <a href="#addresses">
              <MapPin /> Endereços
            </a>
            <a href="#settings">
              <Settings2 /> Definições
            </a>
            {user.role === "courier" && (
              <Link to="/courier">
                <Truck /> Área do entregador
              </Link>
            )}
          </nav>
          <div className="account-content">
            <section className="account-welcome">
              <span className="account-avatar">
                <UserRound />
              </span>
              <div>
                <span className="eyebrow">{user.email}</span>
                <h2>{user.name}</h2>
                <p>{user.phone ?? "Sem telefone registado."}</p>
              </div>
              <Button asChild variant="outline">
                <Link to="/products" search={{ q: "", category: "" }}>
                  Explorar <ArrowRight />
                </Link>
              </Button>
            </section>
            <section className="account-metrics">
              <div>
                <PackageCheck />
                <span>
                  <strong>{orders.data ? orders.data.meta.total : "…"}</strong>
                  <small>Encomendas reais</small>
                </span>
              </div>
              <div>
                <Heart />
                <span>
                  <strong>{ready ? favorites.length : "…"}</strong>
                  <small>Itens guardados</small>
                </span>
              </div>
              <div>
                <MapPin />
                <span>
                  <strong>{addresses.data ? addresses.data.length : "…"}</strong>
                  <small>Endereços guardados</small>
                </span>
              </div>
            </section>
            <section className="account-panel" id="wishlist">
              <div className="account-panel-heading">
                <div>
                  <span className="eyebrow">Guardados para depois</span>
                  <h2>Lista de desejos</h2>
                </div>
                <Button asChild variant="link">
                  <Link to="/favorites">
                    Ver lista <ArrowRight />
                  </Link>
                </Button>
              </div>
              {savedProducts.length ? (
                <div className="saved-list">
                  {savedProducts.slice(0, 3).map((product) => (
                    <Link
                      key={product.id}
                      to="/products/$productId"
                      params={{ productId: product.id }}
                    >
                      <img src={product.image} alt="" width={1024} height={1024} />
                      <span>
                        {product.name}
                        <small>{product.seller}</small>
                      </span>
                      <strong>{formatPrice(product.price)}</strong>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="account-empty">Os artigos que guardar aparecerão aqui.</p>
              )}
            </section>
            <section className="account-panel" id="orders">
              <div className="account-panel-heading">
                <div>
                  <span className="eyebrow">Acompanhe as suas compras</span>
                  <h2>Encomendas recentes</h2>
                </div>
                <Button asChild variant="link">
                  <Link to="/orders">
                    Ver todas <ArrowRight />
                  </Link>
                </Button>
              </div>
              {orders.data && orders.data.data.length > 0 ? (
                <div className="order-list">
                  {orders.data.data.slice(0, 3).map((order) => (
                    <Link
                      className="order-row"
                      key={order.number}
                      to="/orders/$number"
                      params={{ number: order.number }}
                    >
                      <PackageCheck aria-hidden="true" />
                      <span className="order-row-main">
                        <strong>{order.number}</strong>
                        <small>{new Date(order.placed_at).toLocaleDateString("pt-AO")}</small>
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
              ) : (
                <p className="account-empty">
                  {orders.isPending ? "A carregar…" : "Ainda não tem encomendas."}
                </p>
              )}
            </section>
            <AddressesPanel defaultName={user.name} defaultPhone={user.phone ?? ""} />
            <section className="account-panel" id="settings">
              <div className="account-panel-heading">
                <div>
                  <span className="eyebrow">Definições</span>
                  <h2>Perfil e segurança</h2>
                </div>
              </div>
              <ProfileForm />
              <PasswordForm />
              <LogoutButton />
            </section>
          </div>
        </div>
        <DemoNote>
          Catálogo, favoritos e sacola continuam demonstrativos até serem ligados à API.
        </DemoNote>
      </section>
    </Storefront>
  );
}

function VerificationBanner() {
  const { resendVerification } = useAuth();
  const [sending, setSending] = useState(false);

  async function resend() {
    setSending(true);
    try {
      await resendVerification();
      toast.success("Enviámos um novo e-mail de verificação.");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Não foi possível enviar o e-mail.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="demo-note verification-banner" role="status">
      <MailWarning aria-hidden="true" />
      <span>O seu e-mail ainda não foi confirmado. Confirme-o para poder finalizar compras.</span>
      <Button type="button" variant="outline" size="sm" onClick={resend} disabled={sending}>
        {sending ? "A enviar…" : "Reenviar e-mail"}
      </Button>
    </div>
  );
}

function ProfileForm() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string>();
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage(undefined);
    try {
      const updated = await updateProfile({ name, phone: phone.trim() ? phone : null });
      setPhone(updated.phone ?? "");
      toast.success("Perfil actualizado.");
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.fieldErrors());
        if (error.status !== 422) setMessage(error.message);
      } else {
        setMessage("Ocorreu um erro inesperado.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="auth-form account-form" onSubmit={submit} noValidate>
      <h3>Perfil</h3>
      <FormMessage>{message}</FormMessage>
      <Field
        id="profile-name"
        label="Nome completo"
        autoComplete="name"
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={errors["name"]}
      />
      <Field
        id="profile-email"
        label="E-mail"
        type="email"
        value={user?.email ?? ""}
        readOnly
        disabled
        hint="Para alterar o e-mail, contacte o suporte."
      />
      <Field
        id="profile-phone"
        label="Telefone"
        type="tel"
        autoComplete="tel"
        placeholder="9xx xxx xxx"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        error={errors["phone"]}
      />
      <Button type="submit" disabled={saving}>
        {saving ? "A guardar…" : "Guardar perfil"}
      </Button>
    </form>
  );
}

function PasswordForm() {
  const { changePassword } = useAuth();
  const empty = { current_password: "", password: "", password_confirmation: "" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string>();
  const [saving, setSaving] = useState(false);

  const set = (field: keyof typeof empty) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage(undefined);
    try {
      await changePassword(form);
      setForm(empty);
      toast.success("Password alterada.");
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.fieldErrors());
        if (error.status !== 422) setMessage(error.message);
      } else {
        setMessage("Ocorreu um erro inesperado.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="auth-form account-form" onSubmit={submit} noValidate>
      <h3>Alterar password</h3>
      <FormMessage>{message}</FormMessage>
      <Field
        id="pw-current"
        label="Password actual"
        type="password"
        autoComplete="current-password"
        required
        value={form.current_password}
        onChange={set("current_password")}
        error={errors["current_password"]}
      />
      <Field
        id="pw-new"
        label="Nova password"
        type="password"
        autoComplete="new-password"
        required
        value={form.password}
        onChange={set("password")}
        error={errors["password"]}
        hint="Mínimo de 8 caracteres, com letras e números."
      />
      <Field
        id="pw-confirm"
        label="Confirmar nova password"
        type="password"
        autoComplete="new-password"
        required
        value={form.password_confirmation}
        onChange={set("password_confirmation")}
        error={errors["password_confirmation"]}
      />
      <Button type="submit" disabled={saving}>
        {saving ? "A guardar…" : "Alterar password"}
      </Button>
    </form>
  );
}

function LogoutButton() {
  const { logout } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      await logout();
      toast.success("Sessão terminada.");
      router.history.push("/");
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Não foi possível terminar a sessão.",
      );
      setBusy(false);
    }
  }

  return (
    <div className="account-form">
      <h3>Sessão</h3>
      <Button type="button" variant="outline" onClick={submit} disabled={busy}>
        {busy ? "A sair…" : "Terminar sessão"}
      </Button>
    </div>
  );
}
