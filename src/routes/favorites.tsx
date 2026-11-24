import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoNote, EmptyState, ProductGrid, Storefront } from "@/components/marketplace/storefront";
import { useAuth } from "@/lib/auth";
import { useMarketplace } from "@/lib/marketplace-store";
import { useFavoriteProducts } from "@/lib/shop-hooks";

export const Route = createFileRoute("/favorites")({
  head: () => ({
    meta: [
      { title: "Os seus favoritos — Shego" },
      {
        name: "description",
        content: "Encontre os produtos que guardou na sua lista de favoritos da Shego.",
      },
      { property: "og:title", content: "Os seus favoritos — Shego" },
      {
        property: "og:description",
        content: "Encontre os produtos que guardou na sua lista de favoritos da Shego.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const { favorites, ready } = useMarketplace();
  const { status } = useAuth();
  const { saved, isPending } = useFavoriteProducts(favorites);
  return (
    <Storefront>
      <section className="page-shell site-container">
        <div className="page-topline">
          <Link to="/">Início</Link>
          <span>/</span>
          <span>Favoritos</span>
        </div>
        <span className="eyebrow">Guardados para si</span>
        <h1 className="page-title">A sua lista de desejos.</h1>
        <p className="page-description">Um lugar para voltar às coisas de que gostou.</p>
        {!ready || isPending ? (
          <div className="loading-line" role="status">
            A preparar os seus favoritos…
          </div>
        ) : saved.length ? (
          <ProductGrid items={saved} />
        ) : (
          <EmptyState
            title="Ainda não guardou favoritos."
            description="Toque no coração de um produto para o encontrar aqui mais tarde."
            action={
              <Button asChild>
                <Link to="/products" search={{ q: "", category: "" }}>
                  Explorar produtos <ArrowRight />
                </Link>
              </Button>
            }
          />
        )}
        <DemoNote>
          {status === "authenticated"
            ? "Os seus favoritos estão guardados na sua conta."
            : "Inicie sessão para guardar os favoritos na sua conta. Por agora ficam apenas neste navegador."}
        </DemoNote>
      </section>
    </Storefront>
  );
}
