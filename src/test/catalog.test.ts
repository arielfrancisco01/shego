import { describe, expect, it } from "vitest";
import { toProduct, toQueryString, type ApiProduct } from "@/lib/catalog";

const apiProduct: ApiProduct = {
  id: "01JABC",
  slug: "tenis-runner",
  name: "Ténis Runner Move",
  description: "Conforto leve.",
  brand: null,
  condition: "new",
  category: { slug: "desporto", name: "Desporto" },
  store: { id: "S1", slug: "passo-certo", name: "Passo Certo" },
  price: { amount: 2_850_000, currency: "AOA" },
  old_price: { amount: 3_500_000, currency: "AOA" },
  rating: 4.8,
  reviews: 124,
  sold: 342,
  stock: 24,
  featured: true,
  image: "http://localhost:8000/storage/products/product-sneaker.jpg",
  images: [],
  variants: [
    {
      id: "V1",
      sku: "SHG-TENIS-RUNNER",
      attributes: { color: "Branco / Coral" },
      price: { amount: 2_850_000, currency: "AOA" },
      old_price: null,
      stock: 24,
    },
  ],
};

describe("toProduct", () => {
  it("converte unidades menores em Kwanzas e usa o slug como id", () => {
    const product = toProduct(apiProduct);

    expect(product.id).toBe("tenis-runner");
    expect(product.price).toBe(28_500);
    expect(product.oldPrice).toBe(35_000);
    expect(product.seller).toBe("Passo Certo");
    expect(product.category).toBe("Desporto");
    expect(product.color).toBe("Branco / Coral");
    expect(product.featured).toBe(true);
  });

  it("omite preço antigo e destaque quando não existem, e usa imagem de reserva", () => {
    const { variants, ...withoutVariants } = apiProduct;
    void variants;
    const product = toProduct({
      ...withoutVariants,
      old_price: null,
      featured: false,
      image: null,
    });

    expect("oldPrice" in product).toBe(false);
    expect("featured" in product).toBe(false);
    expect(product.color).toBe("");
    expect(product.image.startsWith("data:image/svg+xml")).toBe(true);
  });
});

describe("toQueryString", () => {
  it("devolve vazio sem filtros e ignora valores vazios", () => {
    expect(toQueryString({})).toBe("");
    expect(toQueryString({ q: "  ", category: "", onSale: false })).toBe("");
  });

  it("converte preços para unidades menores e usa os nomes do contrato", () => {
    const query = toQueryString({
      q: "ténis",
      category: "Acessórios",
      minPrice: 10_000,
      maxPrice: 40_000.5,
      onSale: true,
      minRating: 4.7,
      featured: true,
      sort: "price_asc",
      page: 2,
      perPage: 12,
    });
    const params = new URLSearchParams(query);

    expect(params.get("q")).toBe("ténis");
    expect(params.get("category")).toBe("Acessórios");
    expect(params.get("price_min")).toBe("1000000");
    expect(params.get("price_max")).toBe("4000050");
    expect(params.get("on_sale")).toBe("1");
    expect(params.get("rating_min")).toBe("4.7");
    expect(params.get("featured")).toBe("1");
    expect(params.get("sort")).toBe("price_asc");
    expect(params.get("page")).toBe("2");
    expect(params.get("per_page")).toBe("12");
  });

  it("junta os slugs numa lista separada por vírgulas e ignora listas vazias", () => {
    expect(
      new URLSearchParams(toQueryString({ slugs: ["a", "b"], perPage: 48 })).get("slugs"),
    ).toBe("a,b");
    expect(toQueryString({ slugs: [] })).toBe("");
  });
});
