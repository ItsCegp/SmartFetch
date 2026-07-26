import { SmartFetchHttpError } from './errors';
import type {
  HttpMethod,
  SmartFetchClientOptions,
  SmartFetchRequestOptions,
} from './types';

/**
 * Cliente HTTP construido sobre la API nativa Fetch.
 */
export class SmartFetchClient {
  private readonly timeoutMs: number;
  private readonly retries: number;
  private readonly retryDelayMs: number;
  private readonly baseUrl?: string;
  private readonly defaultHeaders: Headers;
    /**
   * Crea una instancia del cliente SmartFetch.
   *
   * @param options - Configuración general del cliente.
   */
  constructor(options: SmartFetchClientOptions = {}) {
    this.timeoutMs = options.timeoutMs ?? 5000;
    this.retries = options.retries ?? 0;
    this.retryDelayMs = options.retryDelayMs ?? 250;
    this.baseUrl = options.baseUrl;
    this.defaultHeaders = new Headers(options.headers ?? {});
  }
  /**
   * Ejecuta una solicitud HTTP mediante Fetch API.
   *
   * @param url - URL relativa o absoluta del recurso.
   * @param options - Opciones específicas de la solicitud.
   * @returns El contenido procesado de la respuesta.
   */
  public request<T = unknown>(
    url: string,
    options: SmartFetchRequestOptions = {},
  ): Promise<T> {
    const method = options.method ?? 'GET';
    const retries = options.retries ?? this.retries;
    const timeoutMs = options.timeoutMs ?? this.timeoutMs;
    const retryDelayMs = options.retryDelayMs ?? this.retryDelayMs;

    return this.executeWithRetry<T>(
      url,
      method,
      options,
      retries,
      timeoutMs,
      retryDelayMs,
    );
  }
    /**
   * Realiza una solicitud HTTP GET.
   *
   * @param url - URL relativa o absoluta del recurso.
   * @param options - Opciones adicionales de la solicitud.
   * @returns El contenido procesado de la respuesta.
   */
  public get<T = unknown>(
    url: string,
    options: Omit<SmartFetchRequestOptions, 'body' | 'method'> = {},
  ): Promise<T> {
    return this.request<T>(url, {
      ...options,
      method: 'GET',
    });
  }

  /**
   * Realiza una solicitud HTTP POST.
   *
   * @param url - URL relativa o absoluta del recurso.
   * @param options - Opciones de la solicitud, incluyendo el cuerpo.
   * @returns El contenido procesado de la respuesta.
   */
  public post<T = unknown>(
    url: string,
    options: SmartFetchRequestOptions = {},
  ): Promise<T> {
    return this.request<T>(url, {
      ...options,
      method: 'POST',
    });
  }
  /**
   * Realiza una solicitud HTTP PUT.
   *
   * @param url - URL relativa o absoluta del recurso.
   * @param options - Opciones de la solicitud, incluyendo el cuerpo.
   * @returns El contenido procesado de la respuesta.
   */
  public put<T = unknown>(
    url: string,
    options: SmartFetchRequestOptions = {},
  ): Promise<T> {
    return this.request<T>(url, {
      ...options,
      method: 'PUT',
    });
  }

  /**
   * Realiza una solicitud HTTP PATCH.
   *
   * @param url - URL relativa o absoluta del recurso.
   * @param options - Opciones de la solicitud, incluyendo el cuerpo.
   * @returns El contenido procesado de la respuesta.
   */
  public patch<T = unknown>(
    url: string,
    options: SmartFetchRequestOptions = {},
  ): Promise<T> {
    return this.request<T>(url, {
      ...options,
      method: 'PATCH',
    });
  }

  /**
   * Realiza una solicitud HTTP DELETE.
   *
   * @param url - URL relativa o absoluta del recurso.
   * @param options - Opciones adicionales de la solicitud.
   * @returns El contenido procesado de la respuesta.
   */
  public delete<T = unknown>(
    url: string,
    options: Omit<SmartFetchRequestOptions, 'body' | 'method'> = {},
  ): Promise<T> {
    return this.request<T>(url, {
      ...options,
      method: 'DELETE',
    });
  }
    /**
   * Ejecuta una solicitud utilizando la configuración de reintentos.
   *
   * En esta primera versión solamente se realiza un intento. La lógica
   * completa de reintentos y timeout será incorporada posteriormente.
   *
   * @param url - URL relativa o absoluta del recurso.
   * @param method - Método HTTP utilizado.
   * @param options - Opciones específicas de la solicitud.
   * @param retries - Número máximo de reintentos configurados.
   * @param timeoutMs - Tiempo máximo de espera configurado.
   * @param retryDelayMs - Espera configurada entre intentos.
   * @returns El contenido procesado de la respuesta.
   */
  private async executeWithRetry<T>(
    url: string,
    method: HttpMethod,
    options: SmartFetchRequestOptions,
    retries: number,
    timeoutMs: number,
    retryDelayMs: number,
  ): Promise<T> {
    void retries;
    void timeoutMs;
    void retryDelayMs;

    const requestInit = this.buildRequestInit(method, options);
    const response = await fetch(this.resolveUrl(url), requestInit);
    const payload = await this.parsePayload(response);

    if (!response.ok) {
      throw new SmartFetchHttpError(
        `Request failed with status ${response.status}`,
        response.status,
        payload,
      );
    }

    return payload as T;
  }

  /**
   * Construye la configuración final utilizada por Fetch API.
   *
   * @param method - Método HTTP de la solicitud.
   * @param options - Opciones proporcionadas por el consumidor.
   * @returns Configuración compatible con Fetch API.
   */
  private buildRequestInit(
    method: HttpMethod,
    options: SmartFetchRequestOptions,
  ): RequestInit {
    const headers = new Headers(this.defaultHeaders);

    if (options.headers) {
      const providedHeaders = new Headers(options.headers);

      providedHeaders.forEach((value, key) => {
        headers.set(key, value);
      });
    }

    const body = this.normalizeBody(options.body);

    if (
      options.body !== undefined &&
      options.body !== null &&
      typeof options.body === 'object' &&
      !(options.body instanceof Blob) &&
      !(options.body instanceof FormData) &&
      !(options.body instanceof URLSearchParams) &&
      !(options.body instanceof ArrayBuffer) &&
      !ArrayBuffer.isView(options.body) &&
      !headers.has('content-type')
    ) {
      headers.set('content-type', 'application/json');
    }

    if (
      typeof options.body === 'string' &&
      !headers.has('content-type')
    ) {
      headers.set('content-type', 'text/plain');
    }

    const {
      body: ignoredBody,
      method: ignoredMethod,
      timeoutMs: ignoredTimeout,
      retries: ignoredRetries,
      retryDelayMs: ignoredRetryDelay,
      ...requestOptions
    } = options;

    void ignoredBody;
    void ignoredMethod;
    void ignoredTimeout;
    void ignoredRetries;
    void ignoredRetryDelay;

    return {
      ...requestOptions,
      method,
      headers,
      body,
    };
  }

  /**
   * Convierte objetos y arreglos en contenido JSON.
   *
   * @param body - Cuerpo original de la solicitud.
   * @returns Cuerpo compatible con Fetch API.
   */
  private normalizeBody(
    body: SmartFetchRequestOptions['body'],
  ): BodyInit | undefined {
    if (body === undefined || body === null) {
      return undefined;
    }

    if (
      typeof body === 'string' ||
      body instanceof Blob ||
      body instanceof FormData ||
      body instanceof URLSearchParams ||
      body instanceof ArrayBuffer ||
      ArrayBuffer.isView(body)
    ) {
      return body;
    }

    return JSON.stringify(body);
  }

  /**
   * Procesa el contenido recibido según su tipo.
   *
   * @param response - Respuesta obtenida mediante Fetch API.
   * @returns Contenido JSON, texto o valor nulo.
   */
  private async parsePayload(response: Response): Promise<unknown> {
    const contentType = response.headers.get('content-type') ?? '';
    const text = await response.text();

    if (!text) {
      return null;
    }

    if (contentType.includes('application/json')) {
      return JSON.parse(text);
    }

    return text;
  }

  /**
   * Combina una ruta relativa con la URL base configurada.
   *
   * @param url - URL relativa o absoluta.
   * @returns URL final de la solicitud.
   */
  private resolveUrl(url: string): string {
    if (/^https?:\/\//i.test(url)) {
      return url;
    }

    if (!this.baseUrl) {
      return url;
    }

    const normalizedBaseUrl = this.baseUrl.endsWith('/')
      ? this.baseUrl
      : `${this.baseUrl}/`;

    return new URL(url, normalizedBaseUrl).toString();
  }
}