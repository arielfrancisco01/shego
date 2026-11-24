import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Box,
  ChartNoAxesCombined,
  CircleDollarSign,
  PackageCheck,
  Plus,
  Star,
  Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoNote, Storefront } from "@/components/marketplace/storefront";
import { formatPrice, products } from "@/lib/marketplace-data";

export const Route = createFileRoute("/seller")({
  head: () => ({
    meta: [
      { title: "Área do vendedor — Shego" },
      {
        name: "description",
        content: "Conheça a área demonstrativa para vendedores independentes da Shego.",
      },
      { property: "og:title", content: "Área do vendedor — Shego" },
      {
        property: "og:description",
        content: "Uma prévia do painel para lojas independentes Shego.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SellerPage,
});

function SellerPage() {
  return (
    <Storefront>
      <section className="seller-dashboard">
        <div className="seller-sidebar">
          <Link to="/" className="wordmark">
            shego<span>.</span>
          </Link>
          <span className="sidebar-caption">ESPAÇO DE VENDEDOR</span>
          <nav aria-label="Navegação do vendedor">
            <a href="#seller-overview" data-active="true">
              <ChartNoAxesCombined /> Visão geral
            </a>
            <a href="#seller-products">
              <Box /> Produtos
            </a>
            <a href="#seller-orders">
              <PackageCheck /> Encomendas
            </a>
            <a href="#seller-store">
              <Store /> A minha loja
            </a>
            <a href="#seller-performance">
              <Star /> Avaliações e desempenho
            </a>
          </nav>
          <div className="sidebar-help">
            <span className="eyebrow">Uma ideia?</span>
            <p>A sua loja pode ser a próxima grande descoberta.</p>
            <Link to="/products" search={{ q: "", category: "" }}>
              Ver a montra <ArrowRight />
            </Link>
          </div>
        </div>
        <div className="seller-main" id="seller-overview">
          <div className="seller-topbar">
            <div>
              <span className="eyebrow">Painel da loja</span>
              <h1 className="page-title">A sua loja, num relance.</h1>
            </div>
            <Button variant="outline" disabled>
              <Plus /> Novo produto
            </Button>
          </div>
          <section
            className="seller-stats"
            id="seller-performance"
            aria-label="Indicadores da loja"
          >
            <div>
              <span className="seller-stat-title">
                <CircleDollarSign /> Vendas demonstrativas
              </span>
              <strong>{formatPrice(248500)}</strong>
              <small>Exemplo ilustrativo</small>
            </div>
            <div>
              <span className="seller-stat-title">
                <PackageCheck /> Encomendas
              </span>
              <strong>18</strong>
              <small>Dados de demonstração</small>
            </div>
            <div>
              <span className="seller-stat-title">
                <Box /> Produtos ativos
              </span>
              <strong>{products.length}</strong>
              <small>Catálogo de exemplo</small>
            </div>
            <div>
              <span className="seller-stat-title">
                <ChartNoAxesCombined /> Visitas à loja
              </span>
              <strong>1.284</strong>
              <small>Dados de demonstração</small>
            </div>
          </section>
          <section className="seller-panel" id="seller-products">
            <div className="account-panel-heading">
              <div>
                <span className="eyebrow">A sua montra</span>
                <h2>Produtos publicados</h2>
              </div>
              <Button asChild variant="link">
                <Link to="/products" search={{ q: "", category: "" }}>
                  Ver catálogo <ArrowRight />
                </Link>
              </Button>
            </div>
            <div className="seller-product-list">
              {products.slice(0, 4).map((product) => (
                <div key={product.id}>
                  <img src={product.image} alt="" width={1024} height={1024} />
                  <span>
                    {product.name}
                    <small>{product.seller}</small>
                  </span>
                  <span className="seller-product-status">Ativo</span>
                  <strong>{formatPrice(product.price)}</strong>
                </div>
              ))}
            </div>
          </section>
          <section className="seller-lower-panels">
            <div className="seller-panel" id="seller-orders">
              <span className="eyebrow">Acompanhe o movimento</span>
              <h2>Encomendas recentes</h2>
              <p>Quando a sua loja receber encomendas, poderá acompanhar cada etapa por aqui.</p>
              <span className="seller-placeholder">Ainda sem encomendas reais</span>
            </div>
            <div className="seller-panel" id="seller-store">
              <span className="eyebrow">A identidade da sua loja</span>
              <h2>Apresente o seu negócio.</h2>
              <p>Os dados da sua loja serão configuráveis numa futura versão da Shego.</p>
              <span className="seller-placeholder">Perfil da loja demonstrativo</span>
            </div>
            <div className="seller-panel" id="seller-reviews">
              <span className="eyebrow">Voz dos clientes</span>
              <h2>Avaliações da loja</h2>
              <div className="seller-review-rating">
                <strong>4,8</strong>
                <span>★★★★★</span>
              </div>
              <p>
                Classificação ilustrativa; a loja ainda não recebeu avaliações reais nesta prévia.
              </p>
              <span className="seller-placeholder">Sem comentários reais</span>
            </div>
          </section>
        </div>
      </section>
    </Storefront>
  );
}
