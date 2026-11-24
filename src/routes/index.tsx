import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CircleCheck, PackageCheck, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import campaignImage from "@/assets/shego-campaign.jpg";
import { Storefront, SectionHeading } from "@/components/marketplace/storefront";
import { ProductShelf } from "@/components/marketplace/catalog-ui";
import { categories } from "@/lib/marketplace-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Shego — boas descobertas, num só lugar" },
      {
        name: "description",
        content:
          "Descubra moda, tecnologia, acessórios e muito mais no marketplace Shego, feito para Angola.",
      },
      { property: "og:title", content: "Shego — boas descobertas, num só lugar" },
      {
        property: "og:description",
        content: "Descubra lojas e produtos de Angola num marketplace com identidade própria.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <Storefront>
      <div className="home-page site-container">
        <section className="campaign-hero" aria-label="Campanha Shego">
          <img
            src={campaignImage}
            alt="Moda Shego numa tarde luminosa em Luanda"
            width={1600}
            height={900}
            fetchPriority="high"
          />
          <div className="campaign-shade" />
          <div className="campaign-content">
            <span className="campaign-label">
              <Sparkles /> A nova estação chegou
            </span>
            <h1>
              Encontre o<br />
              seu próximo <em>favorito.</em>
            </h1>
            <p>Escolhas com personalidade, de lojas que têm algo a dizer.</p>
            <Button asChild size="lg" className="button-hero">
              <Link to="/products" search={{ q: "", category: "" }}>
                Descobrir a Shego <ArrowRight />
              </Link>
            </Button>
            <span className="campaign-footnote">ESTILO, TECNOLOGIA E MUITO MAIS · LUANDA</span>
          </div>
          <div className="campaign-pagination" aria-hidden="true">
            <span />
            <i />
            <i />
          </div>
        </section>

        <section className="trust-strip" aria-label="Compromissos da Shego">
          <div>
            <PackageCheck />
            <span>
              <strong>Entrega local</strong>
              <small>Na sua zona, com cuidado</small>
            </span>
          </div>
          <div>
            <ShieldCheck />
            <span>
              <strong>Lojas independentes</strong>
              <small>Descubra quem está por trás</small>
            </span>
          </div>
          <div>
            <CircleCheck />
            <span>
              <strong>Uma só montra</strong>
              <small>Mais escolhas num só lugar</small>
            </span>
          </div>
        </section>

        <section className="category-section">
          <SectionHeading
            eyebrow="O que lhe apetece?"
            title="Um mundo de escolhas."
            description="Comece por onde a curiosidade o levar."
          />
          <div className="category-grid">
            {categories.map((category, index) => (
              <Link
                key={category.name}
                to="/products"
                search={{ q: "", category: category.name }}
                className={`category-tile ${category.color}`}
              >
                <span className="category-index">0{index + 1}</span>
                <span className="category-symbol" aria-hidden="true">
                  {category.icon}
                </span>
                <strong>{category.name}</strong>
                <ArrowRight className="category-arrow" />
              </Link>
            ))}
          </div>
        </section>

        <section className="featured-section">
          <SectionHeading
            eyebrow="Feitos para descobrir"
            title="Favoritos da comunidade."
            description="Peças que já conquistaram quem compra por aqui."
            to="/products"
          />
          <ProductShelf filters={{ featured: true, perPage: 4 }} />
        </section>

        <section className="seller-banner">
          <div className="seller-banner-text">
            <span className="eyebrow">Para quem faz acontecer</span>
            <h2>
              A sua próxima loja
              <br />
              começa aqui.
            </h2>
            <p>
              Tem produtos que merecem ser descobertos? Junte-se a uma montra feita para crescer
              consigo.
            </p>
            <Button asChild variant="outline" size="lg">
              <Link to="/seller">
                Conhecer a área de vendedor <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="seller-banner-stamp" aria-hidden="true">
            FEITO
            <br />
            AQUI<span>✳</span>
          </div>
        </section>

        <section className="new-arrivals-section">
          <SectionHeading
            eyebrow="Acabaram de chegar"
            title="Novidades para si."
            description="Uma seleção fresca, escolhida para despertar curiosidade."
            to="/products"
          />
          <ProductShelf filters={{ sort: "newest", perPage: 4 }} />
        </section>
      </div>
    </Storefront>
  );
}
