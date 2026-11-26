// Cliente da API Shego (autenticação por cookie Sanctum, D3).
// Corre no browser: o cookie de sessão e o XSRF-TOKEN pertencem ao domínio da API.

const rawApiUrl = import.meta.env.VITE_API_URL;
export const API_URL: string = (rawApiUrl ?? "http://localhost:8000").replace(/\/$/, "");

/** Formato de erro da API (RFC 9457, application/problem+json). */
export type ProblemDetails = {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  request_id?: string | null;
  errors?: Record<string, string[]>;
};

export class ApiError extends Error {
  readonly status: number;
  readonly problem: ProblemDetails;

  constructor(problem: ProblemDetails) {
    super(problem.detail ?? problem.title);
    this.name = "ApiError";
    this.status = problem.status;
    this.problem = problem;
  }

  /** Primeira mensagem de erro por campo, ex.: { email: "Credenciais inválidas." } */
  fieldErrors(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [field, messages] of Object.entries(this.problem.errors ?? {})) {
      const first = messages[0];
      if (first) result[field] = first;
    }
    return result;
  }
}

function xsrfToken(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : "";
}

let csrfRequest: Promise<void> | null = null;

async function fetchCsrfCookie(): Promise<void> {
  csrfRequest ??= fetch(`${API_URL}/sanctum/csrf-cookie`, { credentials: "include" })
    .then(() => undefined)
    .finally(() => {
      csrfRequest = null;
    });
  await csrfRequest;
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
};

async function parseProblem(response: Response): Promise<ProblemDetails> {
  try {
    const data = (await response.json()) as Partial<ProblemDetails>;
    return {
      title: data.title ?? "Erro no pedido",
      status: data.status ?? response.status,
      ...(data.detail !== undefined ? { detail: data.detail } : {}),
      ...(data.errors !== undefined ? { errors: data.errors } : {}),
      ...(data.request_id !== undefined ? { request_id: data.request_id } : {}),
    };
  } catch {
    return { title: "Erro no pedido", status: response.status };
  }
}

export async function api<T = void>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? "GET";
  const isWrite = method !== "GET";

  if (isWrite && !xsrfToken()) await fetchCsrfCookie();

  async function send(): Promise<Response> {
    const headers: Record<string, string> = { Accept: "application/json", ...options.headers };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (isWrite) headers["X-XSRF-TOKEN"] = xsrfToken();

    const init: RequestInit = { method, credentials: "include", headers };
    if (options.body !== undefined) init.body = JSON.stringify(options.body);
    if (options.signal) init.signal = options.signal;

    try {
      return await fetch(`${API_URL}/api/v1${path}`, init);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      throw new ApiError({
        title: "Sem ligação ao servidor",
        status: 0,
        detail: "Não foi possível contactar o servidor. Verifique a sua ligação e tente novamente.",
      });
    }
  }

  let response = await send();

  // Token CSRF caducado: renova o cookie e repete uma vez.
  if (response.status === 419 && isWrite) {
    await fetchCsrfCookie();
    response = await send();
  }

  if (!response.ok) throw new ApiError(await parseProblem(response));
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
