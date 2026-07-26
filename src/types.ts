export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * Opciones de configuración para el cliente SmartFetch.
 */
export interface SmartFetchClientOptions {
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
  baseUrl?: string;
  headers?: HeadersInit;
}

/**
 * Opciones específicas de solicitud admitidas por el cliente SmartFetch.
 */
export interface SmartFetchRequestOptions
  extends Omit<RequestInit, 'body' | 'method' | 'signal'> {
  method?: HttpMethod;
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
  body?: BodyInit | Record<string, unknown> | Array<unknown> | null;
}