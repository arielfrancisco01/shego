import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowRight,
  BadgeCheck,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  Store,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useMarketplace } from "@/lib/marketplace-store";
import { formatPrice, products, type Product } from "@/lib/marketplace-data";

export function Storefront({ children }: { children: ReactNode }) {
  return (
    <div className="storefront min-h-screen bg-background text-foreground">
      <AnnouncementBar />
      <Header />
      <main>{children}</main>
      <Footer />
      <MobileDock />
    </div>
  );
}

function AnnouncementBar() {
  return (
    <div className="announcement-bar">
      <span>O melhor da descoberta, à sua porta.</span>
      <span className="announcement-location">Entrega e prazo a combinar com a loja</span>
    </div>
  );
}

function Header() {
  const navigate = useNavigate({ from: "/" });
  const { cart, favorites } = useMarketplace();
  const { user, status } = useAuth();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void navigate({ to: "/products", search: { q: query.trim(), category: "" } });
    setMenuOpen(false);
  }

  return (
    <header className="site-header">
      <div className="header-main site-container">
        <Button
          className="mobile-menu-trigger"
          variant="ghost"
          size="icon"
          aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </Button>
        <Link to="/" className="wordmark" aria-label="Shego — início">
          shego<span>.</span>
        </Link>
        <form className="header-search" onSubmit={search} role="search">
          <Search aria-hidden="true" />
          <input
            aria-label="Pesquisar produtos"
            placeholder="O que procura hoje?"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Button type="submit" size="sm" aria-label="Pesquisar">
            Pesquisar
          </Button>
        </form>
        <nav className="header-actions" aria-label="Acesso rápido">
          <Button asChild variant="ghost" className="header-action">
            <Link to="/favorites" aria-label={`Favoritos, ${favorites.length} guardados`}>
              <Heart />
              <span>Favoritos</span>
              {favorites.length > 0 && <b className="action-count">{favorites.length}</b>}
            </Link>
          </Button>
          <Button asChild variant="ghost" className="header-action">
            {status === "authenticated" && user ? (
              <Link to="/account" aria-label={`A minha conta, ${user.name}`}>
                <UserRound />
                <span>{user.name.split(" ")[0]}</span>
              </Link>
            ) : (
              <Link to="/login" search={{}} aria-label="Entrar na conta">
                <UserRound />
                <span>Entrar</span>
              </Link>
            )}
          </Button>
          <Button asChild variant="ghost" className="header-action cart-action">
            <Link to="/cart" aria-label={`Carrinho, ${cartCount} artigos`}>
              <ShoppingBag />
              <span>Sacola</span>
              {cartCount > 0 && <b className="action-count">{cartCount}</b>}
            </Link>
          </Button>
        </nav>
      </div>
      <nav
        className={`category-nav ${menuOpen ? "category-nav-open" : ""}`}
        aria-label="Navegação principal"
      >
        <div className="site-container category-nav-inner">
          <Link to="/products" search={{ q: "", category: "" }} onClick={() => setMenuOpen(false)}>
            Explorar tudo
          </Link>
          <Link
            to="/products"
            search={{ q: "", category: "Moda" }}
            onClick={() => setMenuOpen(false)}
          >
            Moda
          </Link>
          <Link
            to="/products"
            search={{ q: "", category: "Tecnologia" }}
            onClick={() => setMenuOpen(false)}
          >
            Tecnologia
          </Link>
          <Link
            to="/products"
            search={{ q: "", category: "Acessórios" }}
            onClick={() => setMenuOpen(false)}
          >
            Acessórios
          </Link>
          <Link
            to="/products"
            search={{ q: "", category: "Casa" }}
            onClick={() => setMenuOpen(false)}
          >
            Casa & decoração
          </Link>
          <Link
            to="/products"
            search={{ q: "", category: "Desporto" }}
            onClick={() => setMenuOpen(false)}
          >
            Desporto
          </Link>
          <Link
            to="/products"
            search={{ q: "", category: "Beleza" }}
            onClick={() => setMenuOpen(false)}
          >
            Beleza
          </Link>
          <Link to="/seller" className="seller-nav-link" onClick={() => setMenuOpen(false)}>
            <Store /> Vender na Shego
          </Link>
        </div>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-container footer-main">
        <div className="footer-brand">
          <Link to="/" className="wordmark">
            shego<span>.</span>
          </Link>
          <p>Boas descobertas, bons negócios. Tudo num só lugar.</p>
          <div className="footer-market-label">
            <span className="footer-dot" /> Feito para Angola
          </div>
        </div>
        <div className="footer-column">
          <h2>Descobrir</h2>
          <Link to="/products" search={{ q: "", category: "" }}>
            Todos os produtos
          </Link>
          <Link to="/products" search={{ q: "", category: "Moda" }}>
            Moda & acessórios
          </Link>
          <Link to="/products" search={{ q: "", category: "Tecnologia" }}>
            Tecnologia
          </Link>
        </div>
        <div className="footer-column">
          <h2>A Shego</h2>
          <Link to="/seller">Vender connosco</Link>
          <Link to="/account">A minha conta</Link>
          <Link to="/favorites">Os meus favoritos</Link>
        </div>
        <div className="footer-note">
          <p>Uma boa descoberta muda o dia.</p>
          <ArrowDownRight aria-hidden="true" />
        </div>
      </div>
      <div className="site-container footer-bottom">
        <span>© 2026 Shego. Uma montra de lojas independentes.</span>
        <span>Preços de demonstração em Kwanzas</span>
      </div>
    </footer>
  );
}

export function MobileDock() {
  const { cart } = useMarketplace();
  const { status } = useAuth();
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  return (
    <nav className="mobile-dock" aria-label="Navegação móvel">
      <Link to="/products" search={{ q: "", category: "" }}>
        <Search />
        <span>Explorar</span>
      </Link>
      <Link to="/favorites">
        <Heart />
        <span>Favoritos</span>
      </Link>
      <Link to="/cart">
        <ShoppingBag />
        <span>Sacola{count > 0 ? ` (${count})` : ""}</span>
      </Link>
      {status === "authenticated" ? (
        <Link to="/account">
          <UserRound />
          <span>Conta</span>
        </Link>
      ) : (
        <Link to="/login" search={{}}>
          <UserRound />
          <span>Entrar</span>
        </Link>
      )}
    </nav>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, favorites, toggleFavorite } = useMarketplace();
  const favorite = favorites.includes(product.id);
  const discount = product.oldPrice
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : undefined;

  return (
    <article className="product-card">
      <div className="product-image-wrap">
        <Link
          to="/products/$productId"
          params={{ productId: product.id }}
          className="product-image-link"
          aria-label={`Ver ${product.name}`}
        >
          <img src={product.image} alt={product.name} width={1024} height={1024} loading="lazy" />
        </Link>
        {discount && <span className="discount-tag">−{discount}%</span>}
        <Button
          variant="secondary"
          size="icon"
          className={`favorite-button ${favorite ? "favorite-active" : ""}`}
          aria-label={
            favorite
              ? `Remover ${product.name} dos favoritos`
              : `Guardar ${product.name} nos favoritos`
          }
          aria-pressed={favorite}
          onClick={() => toggleFavorite(product.id)}
        >
          <Heart fill={favorite ? "currentColor" : "none"} />
        </Button>
      </div>
      <div className="product-card-details">
        <span className="product-seller">
          {product.seller}{" "}
          <span className="stock-indicator">
            {product.stock < 8 ? "Poucas unidades" : "Em stock"}
          </span>
        </span>
        <Link to="/products/$productId" params={{ productId: product.id }} className="product-name">
          {product.name}
        </Link>
        <div className="product-rating">
          <span>★</span> {product.rating.toFixed(1)}{" "}
          <span className="rating-reviews">({product.reviews})</span>
        </div>
        <div className="product-price-row">
          <strong>{formatPrice(product.price)}</strong>
          {product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}
        </div>
        <Button
          variant="outline"
          className="product-add-button"
          onClick={() => {
            addToCart(product.id);
            toast.success(`${product.name} adicionado à sacola`);
          }}
        >
          <ShoppingBag /> Adicionar à sacola
        </Button>
      </div>
    </article>
  );
}

export function ProductGrid({ items = products }: { items?: Product[] }) {
  return (
    <div className="product-grid">
      {items.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  to,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  to?: "/products";
}) {
  return (
    <div className="section-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {to && (
        <Button asChild variant="link" className="section-link">
          <Link to={to} search={{ q: "", category: "" }}>
            Ver todos <ArrowRight />
          </Link>
        </Button>
      )}
    </div>
  );
}

export function DemoNote({
  children = "Experiência demonstrativa. Os produtos, vendedores e preços apresentados são ilustrativos.",
}: {
  children?: string;
}) {
  return (
    <div className="demo-note">
      <BadgeCheck aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <ShoppingBag aria-hidden="true" />
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function BrowseButton() {
  return (
    <Button asChild>
      <Link to="/products" search={{ q: "", category: "" }}>
        Explorar produtos <ArrowRight />
      </Link>
    </Button>
  );
}
