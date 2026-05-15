import { env } from "../config/env";
import { ApiClientError, type ApiErrorPayload } from "../types/api";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type RequestOptions = {
  method?: HttpMethod;
  body?: unknown;
  headers?: HeadersInit;
  token?: string | null;
  cache?: RequestCache;
  next?: { revalidate?: number | false; tags?: string[] };
  signal?: AbortSignal;
};

/**
 * Lightweight fetch wrapper around the project's backend.
 * Always returns parsed JSON or throws `ApiClientError`.
 *
 * The wrapper is environment-agnostic: pass `token` explicitly so the
 * same client works in both server actions (reading cookies) and the
 * browser (reading from the auth store).
 */
async function request<TResponse>(
  path: string,
  options: RequestOptions = {},
): Promise<TResponse> {
  const { method = "GET", body, headers, token, cache, next, signal } = options;

  const url = path.startsWith("http")
    ? path
    : `${env.API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

  const finalHeaders = new Headers(headers);
  if (!finalHeaders.has("Content-Type") && body !== undefined) {
    finalHeaders.set("Content-Type", "application/json");
  }
  if (token) {
    finalHeaders.set("Authorization", `Bearer ${token}`);
  }
  finalHeaders.set("Accept", "application/json");

  const response = await fetch(url, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache,
    next,
    signal,
  });

  const isJson = response.headers
    .get("content-type")
    ?.includes("application/json");

  const payload: unknown = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const errorPayload: ApiErrorPayload = isJson
      ? toErrorPayload(payload, response.status)
      : {
          message: typeof payload === "string" ? payload : response.statusText,
          status: response.status,
        };
    throw new ApiClientError(errorPayload);
  }

  return payload as TResponse;
}

function toErrorPayload(payload: unknown, status: number): ApiErrorPayload {
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    return {
      message:
        typeof obj.message === "string" ? obj.message : "Request failed",
      status,
      code: typeof obj.code === "string" ? obj.code : undefined,
      fieldErrors:
        obj.fieldErrors && typeof obj.fieldErrors === "object"
          ? (obj.fieldErrors as Record<string, string[]>)
          : undefined,
    };
  }
  return { message: "Request failed", status };
}

export const apiClient = {
  get<T>(path: string, options?: Omit<RequestOptions, "method" | "body">) {
    return request<T>(path, { ...options, method: "GET" });
  },
  post<T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">,
  ) {
    return request<T>(path, { ...options, method: "POST", body });
  },
  put<T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">,
  ) {
    return request<T>(path, { ...options, method: "PUT", body });
  },
  patch<T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">,
  ) {
    return request<T>(path, { ...options, method: "PATCH", body });
  },
  delete<T>(path: string, options?: Omit<RequestOptions, "method" | "body">) {
    return request<T>(path, { ...options, method: "DELETE" });
  },
};

export type ApiClient = typeof apiClient;
