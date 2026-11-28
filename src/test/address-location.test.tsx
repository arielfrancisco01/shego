import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  AddressFields,
  describeGeocoded,
  emptyAddress,
  mergeGeocoded,
  type AddressFormValues,
} from "@/components/marketplace/address-ui";

const api = vi.hoisted(() => ({ reverseGeocode: vi.fn(), fetchProvinces: vi.fn() }));
vi.mock("@/lib/orders-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/orders-api")>()),
  ...api,
}));

describe("mergeGeocoded", () => {
  const base = emptyAddress({ recipient_name: "Ariel", phone: "923456789" });

  it("preenche só o que a geocodificação devolveu e lista o que falta", () => {
    const { values, missing } = mergeGeocoded(base, {
      province: { slug: "luanda", name: "Luanda" },
      municipality: "Cacuaco",
      neighbourhood: null,
      street: null,
    });

    expect(values).toMatchObject({
      province: "luanda",
      municipality: "Cacuaco",
      neighbourhood: "",
      street: "",
      recipient_name: "Ariel",
    });
    expect(missing).toEqual(["rua"]);
  });

  it("mantém o que o utilizador já escreveu quando o serviço não devolve esse campo", () => {
    const { values, missing } = mergeGeocoded(
      { ...base, street: "Rua minha", province: "luanda", municipality: "Viana" },
      {
        province: null,
        municipality: null,
        neighbourhood: "Zango",
        street: null,
      },
    );

    expect(values).toMatchObject({
      street: "Rua minha",
      province: "luanda",
      municipality: "Viana",
      neighbourhood: "Zango",
    });
    expect(missing).toEqual([]);
  });
});

describe("describeGeocoded", () => {
  it("explica o que falta e avisa quando a localização é pouco precisa", () => {
    expect(describeGeocoded([], 30)).toContain("Preenchemos a morada");
    expect(describeGeocoded(["município", "rua"], 30)).toContain("município, rua");
    expect(describeGeocoded([], 3000)).toContain("pouco precisa");
  });
});

describe("botão 'Usar a minha localização actual'", () => {
  const getCurrentPosition = vi.fn();

  beforeEach(() => {
    api.reverseGeocode.mockReset();
    api.fetchProvinces.mockReset().mockResolvedValue([{ slug: "luanda", name: "Luanda" }]);
    getCurrentPosition
      .mockReset()
      .mockImplementation((success: PositionCallback) =>
        success({
          coords: { latitude: -8.8383, longitude: 13.2344, accuracy: 25 },
        } as GeolocationPosition),
      );
    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition },
      configurable: true,
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, "geolocation");
  });

  function Harness() {
    const [values, setValues] = useState<AddressFormValues>(
      emptyAddress({ recipient_name: "Ariel", phone: "923456789" }),
    );
    return <AddressFields values={values} onChange={setValues} />;
  }

  function renderHarness() {
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <Harness />
      </QueryClientProvider>,
    );
  }

  it("preenche província, município, bairro e rua automaticamente", async () => {
    api.reverseGeocode.mockResolvedValue({
      province: { slug: "luanda", name: "Luanda" },
      municipality: "Cacuaco",
      neighbourhood: "Kikolo",
      street: "Rua 5, 12",
    });
    renderHarness();
    await screen.findByRole("option", { name: "Luanda" });

    fireEvent.click(screen.getByRole("button", { name: /localização actual/i }));

    await waitFor(() =>
      expect((screen.getByLabelText("Município") as HTMLInputElement).value).toBe("Cacuaco"),
    );
    expect((screen.getByLabelText("Bairro (opcional)") as HTMLInputElement).value).toBe("Kikolo");
    expect((screen.getByLabelText("Rua e número da casa") as HTMLInputElement).value).toBe(
      "Rua 5, 12",
    );
    expect((screen.getByLabelText("Província") as HTMLSelectElement).value).toBe("luanda");
    expect(api.reverseGeocode).toHaveBeenCalledWith(-8.8383, 13.2344);
    expect(await screen.findByText(/Preenchemos a morada/)).toBeTruthy();
  });

  it("se o serviço falhar, guarda a localização e pede para escrever a morada", async () => {
    api.reverseGeocode.mockRejectedValue(new Error("503"));
    renderHarness();

    fireEvent.click(screen.getByRole("button", { name: /localização actual/i }));

    expect(await screen.findByText(/não conseguimos preencher a morada/i)).toBeTruthy();
    expect(screen.getByText(/Localização registada/)).toBeTruthy();
    expect((screen.getByLabelText("Município") as HTMLInputElement).value).toBe("");
  });
});
