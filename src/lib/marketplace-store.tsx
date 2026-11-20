import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartLine } from "@/lib/marketplace-data";

type MarketplaceContextValue = {
  cart: CartLine[];
  favorites: string[];
  ready: boolean;
  addToCart: (productId: string, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => void;
};

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

export function MarketplaceProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const storedCart = localStorage.getItem("shego-cart");
      const storedFavorites = localStorage.getItem("shego-favorites");
      if (storedCart) setCart(JSON.parse(storedCart) as CartLine[]);
      if (storedFavorites) setFavorites(JSON.parse(storedFavorites) as string[]);
    } catch {
      localStorage.removeItem("shego-cart");
      localStorage.removeItem("shego-favorites");
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem("shego-cart", JSON.stringify(cart));
    localStorage.setItem("shego-favorites", JSON.stringify(favorites));
  }, [cart, favorites, ready]);

  const addToCart = useCallback((productId: string, quantity = 1) => {
    setCart((current) => {
      const existing = current.find((line) => line.productId === productId);
      return existing
        ? current.map((line) =>
            line.productId === productId ? { ...line, quantity: line.quantity + quantity } : line,
          )
        : [...current, { productId, quantity }];
    });
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setCart((current) =>
      quantity < 1
        ? current.filter((line) => line.productId !== productId)
        : current.map((line) => (line.productId === productId ? { ...line, quantity } : line)),
    );
  }, []);

  const removeFromCart = useCallback(
    (productId: string) => updateQuantity(productId, 0),
    [updateQuantity],
  );
  const clearCart = useCallback(() => setCart([]), []);
  const toggleFavorite = useCallback((productId: string) => {
    setFavorites((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    );
  }, []);

  const value = useMemo(
    () => ({ cart, favorites, ready, addToCart, updateQuantity, removeFromCart, clearCart, toggleFavorite }),
    [cart, favorites, ready, addToCart, updateQuantity, removeFromCart, clearCart, toggleFavorite],
  );

  return <MarketplaceContext.Provider value={value}>{children}</MarketplaceContext.Provider>;
}

export function useMarketplace() {
  const context = useContext(MarketplaceContext);
  if (!context) throw new Error("useMarketplace deve ser usado dentro de MarketplaceProvider.");
  return context;
}