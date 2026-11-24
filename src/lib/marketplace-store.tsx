import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import type { CartLine } from "@/lib/marketplace-data";
import {
  MAX_PER_LINE,
  cartToLines,
  deleteCart,
  deleteFavorite,
  errorMessage,
  fetchCart,
  fetchFavorites,
  mergeCart,
  mergeFavorites,
  putCartItem,
  putFavorite,
} from "@/lib/shop-api";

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

const CART_KEY = "shego-cart";
const FAVORITES_KEY = "shego-favorites";

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    localStorage.removeItem(key);
    return fallback;
  }
}

function withQuantity(cart: CartLine[], productId: string, quantity: number): CartLine[] {
  if (quantity < 1) return cart.filter((line) => line.productId !== productId);
  const exists = cart.some((line) => line.productId === productId);
  return exists
    ? cart.map((line) => (line.productId === productId ? { ...line, quantity } : line))
    : [...cart, { productId, quantity }];
}

/**
 * Sacola e favoritos.
 * - Visitante: guardados no navegador (localStorage).
 * - Utilizador autenticado: guardados no servidor. Ao iniciar sessão, o que o visitante
 *   tinha no navegador é fundido na conta uma única vez e depois apagado do navegador.
 */
export function MarketplaceProvider({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const userId = user?.id ?? null;
  const serverMode = status === "authenticated";

  const [cart, setCart] = useState<CartLine[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  // Referências para as funções estáveis lerem sempre o valor mais recente.
  const cartRef = useRef(cart);
  const favoritesRef = useRef(favorites);
  const serverModeRef = useRef(serverMode);
  cartRef.current = cart;
  favoritesRef.current = favorites;
  serverModeRef.current = serverMode;

  // Os pedidos ao servidor correm um de cada vez, pela ordem em que o utilizador os fez.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const syncedUser = useRef<string | null>(null);

  const enqueue = useCallback((job: () => Promise<void>) => {
    queue.current = queue.current.then(job).catch(() => undefined);
  }, []);

  // Carrega o estado certo sempre que o modo (visitante / utilizador) muda.
  useEffect(() => {
    if (status === "loading") return;

    if (status === "guest") {
      syncedUser.current = null;
      setCart(readStorage<CartLine[]>(CART_KEY, []));
      setFavorites(readStorage<string[]>(FAVORITES_KEY, []));
      setReady(true);
      return;
    }

    // Autenticado: sincroniza uma vez por utilizador (o StrictMode corre os efeitos duas vezes).
    if (syncedUser.current === userId) return;
    syncedUser.current = userId;
    setReady(false);

    const localCart = readStorage<CartLine[]>(CART_KEY, []);
    const localFavorites = readStorage<string[]>(FAVORITES_KEY, []);

    void (async () => {
      const [cartResult, favoritesResult] = await Promise.allSettled([
        localCart.length ? mergeCart(localCart) : fetchCart(),
        localFavorites.length ? mergeFavorites(localFavorites) : fetchFavorites(),
      ]);
      if (syncedUser.current !== userId) return; // o utilizador mudou entretanto

      if (cartResult.status === "fulfilled") {
        setCart(cartToLines(cartResult.value));
        localStorage.removeItem(CART_KEY);
      } else {
        setCart(localCart);
        toast.error("Não foi possível sincronizar a sua sacola.");
      }

      if (favoritesResult.status === "fulfilled") {
        setFavorites(favoritesResult.value);
        localStorage.removeItem(FAVORITES_KEY);
      } else {
        setFavorites(localFavorites);
        toast.error("Não foi possível sincronizar os seus favoritos.");
      }

      setReady(true);
    })();
  }, [status, userId]);

  // Visitante: guarda no navegador (nunca guarda dados do servidor).
  useEffect(() => {
    if (!ready || serverMode) return;
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }, [cart, favorites, ready, serverMode]);

  const syncCart = useCallback(
    (job: () => Promise<{ items: { product: string; quantity: number }[] } | null>) => {
      enqueue(async () => {
        try {
          const result = await job();
          if (result)
            setCart(
              result.items.map((item) => ({ productId: item.product, quantity: item.quantity })),
            );
        } catch (error) {
          toast.error(errorMessage(error));
          // Volta ao estado real do servidor.
          try {
            setCart(cartToLines(await fetchCart()));
          } catch {
            /* mantém o estado actual */
          }
        }
      });
    },
    [enqueue],
  );

  const setQuantity = useCallback(
    (productId: string, quantity: number) => {
      const next = Math.max(0, Math.min(MAX_PER_LINE, quantity));
      setCart((current) => withQuantity(current, productId, next));
      if (serverModeRef.current) syncCart(() => putCartItem(productId, next));
    },
    [syncCart],
  );

  const addToCart = useCallback(
    (productId: string, quantity = 1) => {
      const current = cartRef.current.find((line) => line.productId === productId)?.quantity ?? 0;
      if (current >= MAX_PER_LINE) {
        toast.info(`O máximo é ${MAX_PER_LINE} unidades por produto.`);
        return;
      }
      setQuantity(productId, current + quantity);
    },
    [setQuantity],
  );

  const updateQuantity = useCallback(
    (productId: string, quantity: number) => setQuantity(productId, quantity),
    [setQuantity],
  );

  const removeFromCart = useCallback(
    (productId: string) => setQuantity(productId, 0),
    [setQuantity],
  );

  const clearCart = useCallback(() => {
    setCart([]);
    if (serverModeRef.current) syncCart(() => deleteCart());
  }, [syncCart]);

  const toggleFavorite = useCallback(
    (productId: string) => {
      const isFavorite = favoritesRef.current.includes(productId);
      setFavorites((current) =>
        isFavorite ? current.filter((id) => id !== productId) : [productId, ...current],
      );

      if (!serverModeRef.current) return;
      enqueue(async () => {
        try {
          await (isFavorite ? deleteFavorite(productId) : putFavorite(productId));
        } catch (error) {
          toast.error(errorMessage(error));
          try {
            setFavorites(await fetchFavorites());
          } catch {
            /* mantém o estado actual */
          }
        }
      });
    },
    [enqueue],
  );

  const value = useMemo(
    () => ({
      cart,
      favorites,
      ready,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleFavorite,
    }),
    [cart, favorites, ready, addToCart, updateQuantity, removeFromCart, clearCart, toggleFavorite],
  );

  return <MarketplaceContext.Provider value={value}>{children}</MarketplaceContext.Provider>;
}

export function useMarketplace() {
  const context = useContext(MarketplaceContext);
  if (!context) throw new Error("useMarketplace deve ser usado dentro de MarketplaceProvider.");
  return context;
}
