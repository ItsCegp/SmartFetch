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
  private readonly baseUrl?: string;
  private readonly defaultHeaders: Headers;

  /**
   * Crea una instancia del cliente SmartFetch.
   *
   * @param options - Configuración general del cliente.
   */
  constructor(options: SmartFetchClientOptions = {}) {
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
  public async request<T = unknown>(
    url: string,
    options: SmartFetchRequestOptions = {},
  ): Promise<T> {
    const method = options.method ?? 'GET';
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