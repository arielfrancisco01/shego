import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Heart, MapPin, PackageCheck, Settings2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoNote, Storefront } from "@/components/marketplace/storefront";
import { formatPrice, products } from "@/lib/marketplace-data";
import { useMarketplace } from "@/lib/marketplace-store";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [
    { title: "A minha conta — Shego" },
    { name: "description", content: "Veja o painel de demonstração da sua conta Shego." },
    { property: "og:title", content: "A minha conta — Shego" },
    { property: "og:description", content: "Veja o painel de demonstração da sua conta Shego." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AccountPage,
});

function AccountPage() {
  const { favorites, ready } = useMarketplace();
  const savedProducts = products.filter((product) => favorites.includes(product.id));
  return (
    <Storefront>
      <section className="page-shell site-container">
        <div className="page-topline"><Link to="/">Início</Link><span>/</span><span>A minha conta</span></div>
        <span className="eyebrow">O seu espaço</span>
        <h1 className="page-title">Bem-vindo à sua conta.</h1>
        <p className="page-description">Um espaço para acompanhar as suas escolhas na Shego.</p>
        <DemoNote>A sua conta não está autenticada. Este painel apresenta dados demonstrativos, sem perfil real.</DemoNote>
        <div className="account-layout">
          <nav className="account-nav" aria-label="Área pessoal">
            <Link to="/account" data-active="true"><UserRound /> Visão geral</Link>
            <Link to="/favorites"><Heart /> Lista de desejos <span>{ready ? favorites.length : "…"}</span></Link>
            <a href="#orders"><PackageCheck /> Encomendas</a>
            <a href="#addresses"><MapPin /> Endereços</a>
            <a href="#settings"><Settings2 /> Definições</a>
          </nav>
          <div className="account-content">
            <section className="account-welcome">
              <span className="account-avatar"><UserRound /></span>
              <div><span className="eyebrow">Conta de demonstração</span><h2>A sua próxima descoberta começa por aqui.</h2><p>Explore as lojas Shego e guarde tudo o que lhe chamar a atenção.</p></div>
              <Button asChild variant="outline"><Link to="/products" search={{ q: "", category: "" }}>Explorar <ArrowRight /></Link></Button>
            </section>
            <section className="account-metrics" id="orders">
              <div><PackageCheck /><span><strong>0</strong><small>Encomendas reais</small></span></div>
              <div><Heart /><span><strong>{ready ? favorites.length : "…"}</strong><small>Itens guardados</small></span></div>
              <div><MapPin /><span><strong>—</strong><small>Endereços guardados</small></span></div>
            </section>
            <section className="account-panel" id="addresses">
              <div className="account-panel-heading"><div><span className="eyebrow">Guardados para depois</span><h2>Lista de desejos</h2></div><Button asChild variant="link"><Link to="/favorites">Ver lista <ArrowRight /></Link></Button></div>
              {savedProducts.length ? <div className="saved-list">{savedProducts.slice(0, 3).map((product) => <Link key={product.id} to="/products/$productId" params={{ productId: product.id }}><img src={product.image} alt="" width={1024} height={1024} /><span>{product.name}<small>{product.seller}</small></span><strong>{formatPrice(product.price)}</strong></Link>)}</div> : <p className="account-empty">Os artigos que guardar aparecerão aqui.</p>}
            </section>
            <section className="account-panel" id="settings"><div className="account-panel-heading"><div><span className="eyebrow">Acompanhe as suas compras</span><h2>Encomendas recentes</h2></div></div><p className="account-empty">Ainda não existem encomendas nesta demonstração.</p></section>
          </div>
        </div>
      </section>
    </Storefront>
  );
}