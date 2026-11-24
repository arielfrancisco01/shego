import sneakerImage from "@/assets/product-sneaker.jpg";
import headphonesImage from "@/assets/product-headphones.jpg";
import handbagImage from "@/assets/product-handbag.jpg";
import watchImage from "@/assets/product-watch.jpg";
import lampImage from "@/assets/product-table-lamp.jpg";
import serumImage from "@/assets/product-serum.jpg";

export type Product = {
  id: string;
  name: string;
  category: string;
  image: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviews: number;
  seller: string;
  sold: number;
  stock: number;
  description: string;
  featured?: boolean;
  color: string;
};

export type CartLine = { productId: string; quantity: number };

export const categories = [
  { name: "Moda", icon: "✳", color: "category-coral" },
  { name: "Tecnologia", icon: "⌁", color: "category-sage" },
  { name: "Acessórios", icon: "◇", color: "category-lilac" },
  { name: "Casa", icon: "⌂", color: "category-yellow" },
  { name: "Desporto", icon: "↗", color: "category-blue" },
  { name: "Beleza", icon: "✿", color: "category-pink" },
];

export const products: Product[] = [
  {
    id: "tenis-runner",
    name: "Ténis Runner Move",
    category: "Desporto",
    image: sneakerImage,
    price: 28500,
    oldPrice: 35000,
    rating: 4.8,
    reviews: 124,
    seller: "Passo Certo",
    sold: 342,
    stock: 24,
    description: "Conforto leve para acompanhar o seu ritmo, do treino ao dia a dia.",
    featured: true,
    color: "Branco / Coral",
  },
  {
    id: "auscultadores-studio",
    name: "Auscultadores Studio sem fios",
    category: "Tecnologia",
    image: headphonesImage,
    price: 42500,
    oldPrice: 52000,
    rating: 4.9,
    reviews: 86,
    seller: "Ponto Digital",
    sold: 216,
    stock: 12,
    description: "Som envolvente e conforto para ouvir música, trabalhar e viajar.",
    featured: true,
    color: "Preto",
  },
  {
    id: "mala-aurora",
    name: "Mala tiracolo Aurora",
    category: "Acessórios",
    image: handbagImage,
    price: 32000,
    rating: 4.7,
    reviews: 58,
    seller: "Casa da Moda",
    sold: 158,
    stock: 8,
    description: "Uma mala versátil com acabamento cuidado para todos os dias.",
    featured: true,
    color: "Caramelo",
  },
  {
    id: "relogio-pulse",
    name: "Relógio inteligente Pulse",
    category: "Tecnologia",
    image: watchImage,
    price: 39500,
    oldPrice: 47000,
    rating: 4.6,
    reviews: 91,
    seller: "Ponto Digital",
    sold: 189,
    stock: 17,
    description: "Um parceiro prático para acompanhar o movimento e as suas rotinas.",
    featured: true,
    color: "Verde-oliva",
  },
  {
    id: "tenis-city",
    name: "Ténis City Essential",
    category: "Moda",
    image: sneakerImage,
    price: 24500,
    rating: 4.5,
    reviews: 43,
    seller: "Passo Certo",
    sold: 98,
    stock: 31,
    description: "Design contemporâneo e conforto para percorrer a cidade.",
    color: "Branco",
  },
  {
    id: "mala-essencial",
    name: "Mala de ombro Essencial",
    category: "Moda",
    image: handbagImage,
    price: 27800,
    oldPrice: 33500,
    rating: 4.6,
    reviews: 36,
    seller: "Casa da Moda",
    sold: 74,
    stock: 5,
    description: "Uma silhueta intemporal para completar os seus looks favoritos.",
    color: "Caramelo",
  },
  {
    id: "candeeiro-luz",
    name: "Candeeiro de mesa Luz",
    category: "Casa",
    image: lampImage,
    price: 36700,
    oldPrice: 42000,
    rating: 4.8,
    reviews: 29,
    seller: "Casa Viva",
    sold: 62,
    stock: 7,
    description: "Luz acolhedora e design sereno para transformar o seu espaço.",
    color: "Verde suave",
  },
  {
    id: "serum-vitamina-c",
    name: "Sérum facial vitamina C",
    category: "Beleza",
    image: serumImage,
    price: 18500,
    rating: 4.7,
    reviews: 44,
    seller: "Ritual Natural",
    sold: 103,
    stock: 19,
    description: "Um passo simples para cuidar da pele com leveza na rotina diária.",
    color: "30 ml",
  },
];

export const formatPrice = (amount: number) =>
  `${new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 0 }).format(amount)} Kz`;

export const getProduct = (id: string) => products.find((product) => product.id === id);

export function calculateSubtotal(lines: CartLine[]) {
  return lines.reduce((sum, line) => {
    const product = getProduct(line.productId);
    return product ? sum + product.price * line.quantity : sum;
  }, 0);
}
