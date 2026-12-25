import { API_BASE_URL } from "./env";
import { clearAccessToken, getAccessToken } from "./token";
import {
  ApiRequestError,
  type ApiErrorEnvelope,
  type ApiSuccessEnvelope,
  type PaginationMeta,
} from "@/types/api";

export interface ApiRequestResult<T> {
  data: T;
  message: string;
  meta?: PaginationMeta;
  statusCode: number;
}

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions extends Omit<RequestInit, "body"> {
  params?: Record<string, QueryValue>;
  body?: unknown;
  skipAuth?: boolean;
}

let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function buildUrl(path: string, params?: Record<string, QueryValue>): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiRequestResult<T>> {
  const { params, body, headers: customHeaders, skipAuth = false, ...rest } = options;
  const headers = new Headers(customHeaders);

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  if (!skipAuth) {
    const token = getAccessToken();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  let preparedBody: BodyInit | undefined;
  if (body instanceof FormData) {
    preparedBody = body;
  } else if (body !== undefined && body !== null) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    preparedBody = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, params), {
      ...rest,
      headers,
      body: preparedBody,
    });
  } catch {
    throw new ApiRequestError(
      "Không thể kết nối tới máy chủ CodePass. Kiểm tra lại backend Laravel và NEXT_PUBLIC_API_URL.",
      0
    );
  }

  if (response.status === 204) {
    return {
      data: null as T,
      message: "Thành công.",
      statusCode: 204,
    };
  }

  const rawText = await response.text();
  let parsed: unknown = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuth) {
      clearAccessToken();
      unauthorizedHandler?.();
    }

    const errorPayload = parsed as Partial<ApiErrorEnvelope> | null;
    throw new ApiRequestError(
      errorPayload?.message || `Yêu cầu thất bại (HTTP ${response.status}).`,
      errorPayload?.statusCode ?? response.status,
      errorPayload?.errors,
      errorPayload?.meta
    );
  }

  const envelope = parsed as Partial<ApiSuccessEnvelope<T>> | null;
  if (envelope && typeof envelope === "object" && "data" in envelope) {
    return {
      data: envelope.data as T,
      message: envelope.message || "Thành công.",
      meta: envelope.meta,
      statusCode: envelope.statusCode ?? response.status,
    };
  }

  return {
    data: parsed as T,
    message: "Thành công.",
    statusCode: response.status,
  };
}
