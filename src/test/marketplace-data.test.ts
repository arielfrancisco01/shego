import { describe, expect, it } from "vitest";
import { calculateSubtotal, categories, formatPrice, products } from "@/lib/marketplace-data";

describe("Marketplace demonstration totals", () => {
  it("multiplies each line by its quantity and returns the subtotal in Kwanzas", () => {
    const subtotal = calculateSubtotal([
      { productId: "auscultadores-studio", quantity: 2 },
      { productId: "tenis-runner", quantity: 1 },
    ]);

    expect(subtotal).toBe(113_500);
    expect(formatPrice(subtotal).replace(/\s/g, "")).toBe("113500Kz");
  });

  it("does not include products missing from the demonstration catalog", () => {
    expect(calculateSubtotal([{ productId: "unknown-product", quantity: 3 }])).toBe(0);
  });

  it("has at least one demonstration product in every visible category", () => {
    for (const category of categories) {
      expect(
        products.some((product) => product.category === category.name),
        category.name,
      ).toBe(true);
    }
  });
});
