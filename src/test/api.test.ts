import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "@/lib/api";

const clearCookie = () => {
  document.cookie = "XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": status >= 400 ? "application/problem+json" : "application/json" },
  });
}

describe("api client", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    clearCookie();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    clearCookie();
  });

  it("faz GET com credenciais e sem token CSRF", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: { id: "u1" } }));

    const result = await api<{ data: { id: string } }>("/me");

    expect(result.data.id).toBe("u1");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/me$/);
    expect(init.credentials).toBe("include");
    expect((init.headers as Record<string, string>)["X-XSRF-TOKEN"]).toBeUndefined();
  });

  it("pede o cookie CSRF antes de um POST e envia o token no header", async () => {
    fetchMock.mockImplementation((url: string) => {
      if (url.endsWith("/sanctum/csrf-cookie")) {
        document.cookie = "XSRF-TOKEN=abc%3D; path=/";
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      return Promise.resolve(jsonResponse({ data: { id: "u1" } }));
    });

    await api("/auth/login", { method: "POST", body: { email: "a@b.co", password: "x" } });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [csrfUrl] = fetchMock.mock.calls[0] as [string];
    expect(csrfUrl).toMatch(/\/sanctum\/csrf-cookie$/);
    const [, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["X-XSRF-TOKEN"]).toBe("abc=");
    expect(init.body).toBe(JSON.stringify({ email: "a@b.co", password: "x" }));
  });

  it("converte erros problem+json em ApiError com erros por campo", async () => {
    document.cookie = "XSRF-TOKEN=t; path=/";
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        { title: "Dados inválidos", status: 422, errors: { email: ["Credenciais inválidas."] } },
        422,
      ),
    );

    const error = await api("/auth/login", { method: "POST", body: {} }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(422);
    expect((error as ApiError).fieldErrors()).toEqual({ email: "Credenciais inválidas." });
  });

  it("devolve undefined em respostas 204", async () => {
    document.cookie = "XSRF-TOKEN=t; path=/";
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(api("/auth/logout", { method: "POST" })).resolves.toBeUndefined();
  });

  it("repete uma vez quando o token CSRF caducou (419)", async () => {
    document.cookie = "XSRF-TOKEN=velho; path=/";
    fetchMock.mockImplementation((url: string) => {
      if (url.endsWith("/sanctum/csrf-cookie")) {
        document.cookie = "XSRF-TOKEN=novo; path=/";
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      const call = fetchMock.mock.calls.filter(
        ([u]) => !(u as string).endsWith("/csrf-cookie"),
      ).length;
      return Promise.resolve(
        call === 1
          ? jsonResponse({ title: "Sessão expirada", status: 419 }, 419)
          : jsonResponse({ data: 1 }),
      );
    });

    await expect(api("/me", { method: "PATCH", body: {} })).resolves.toEqual({ data: 1 });
    const writes = fetchMock.mock.calls.filter(([u]) => !(u as string).endsWith("/csrf-cookie"));
    expect(writes).toHaveLength(2);
    expect(
      ((writes[1] as [string, RequestInit])[1].headers as Record<string, string>)["X-XSRF-TOKEN"],
    ).toBe("novo");
  });

  it("trata falhas de rede como ApiError com status 0", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    const error = await api("/me").catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(0);
  });
});
