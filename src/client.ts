import type { FigmaSecrets } from "./schemas.js";

export const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;

export function buildFigmaUrl(baseUrl: string, resourcePath: string, query: Record<string, string | undefined> = {}): URL {
  const parsedBase = new URL(baseUrl);
  if (parsedBase.protocol !== "https:" || parsedBase.hostname !== "api.figma.com") {
    throw new Error("Figma base URL must be https://api.figma.com");
  }
  if (
    parsedBase.port ||
    parsedBase.username ||
    parsedBase.password ||
    parsedBase.pathname !== "/" ||
    parsedBase.search ||
    parsedBase.hash
  ) {
    throw new Error("Figma base URL must be the api.figma.com origin without path, query string, or fragment");
  }

  const normalizedBase = parsedBase.toString().replace(/\/$/, "");
  const url = new URL(`${normalizedBase}${resourcePath.startsWith("/") ? resourcePath : `/${resourcePath}`}`);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) url.searchParams.set(key, value);
  }
  return url;
}

export async function requestJson(
  secrets: FigmaSecrets,
  resourcePath: string,
  query: Record<string, string | undefined> = {},
  timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<unknown> {
  const url = buildFigmaUrl(secrets.baseUrl, resourcePath, query);
  const timeoutSignal = typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(timeoutMs) : undefined;

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "X-Figma-Token": secrets.accessToken,
      },
      ...(timeoutSignal ? { signal: timeoutSignal } : {}),
    });
  } catch (error) {
    if (isTimeoutError(error)) {
      throw new Error(`Figma request timed out after ${timeoutMs} ms`);
    }
    throw error;
  }

  const text = await response.text();
  if (!response.ok) throw createHttpError(response.status, response.statusText, text, secrets.accessToken);

  let body: unknown;
  try {
    body = JSON.parse(text) as unknown;
  } catch {
    throw new Error("Figma response was not valid JSON");
  }
  if (isRecord(body) && typeof body.err === "string" && body.err.length > 0) {
    throw new Error(`Figma API returned an error: ${sanitize(body.err, secrets.accessToken)}`);
  }
  return body;
}

function createHttpError(status: number, statusText: string, responseText: string, token: string): Error {
  let detail = responseText.trim();
  try {
    const parsed = JSON.parse(detail) as unknown;
    if (isRecord(parsed)) {
      const candidate = parsed.err ?? parsed.error ?? parsed.message;
      if (typeof candidate === "string") detail = candidate;
    }
  } catch {
    // Keep a bounded response for non-JSON error bodies.
  }
  return new Error(`Figma request failed (${status} ${statusText}): ${sanitize(detail, token).slice(0, 500) || "empty response"}`);
}

function sanitize(value: string, token: string): string {
  return token ? value.split(token).join("[redacted]") : value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isTimeoutError(error: unknown): boolean {
  return error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError");
}
