import {
  SmartFetchError,
  SmartFetchHttpError,
  SmartFetchTimeoutError,
} from './errors';
import type {
  HttpMethod,
  SmartFetchClientOptions,
  SmartFetchRequestOptions,
} from './types';

/**
 * Cliente HTTP extensible y resiliente construido sobre la Fetch API nativa.
 * Soporta configuración de tiempos de espera (timeout), reintentos automáticos
 * y parseo inteligente de respuestas.
 */
export class SmartFetchClient {
  private readonly timeoutMs: number;
  private readonly retries: number;
  private readonly retryDelayMs: number;
  private readonly baseUrl?: string;
  private readonly defaultHeaders: Headers;

  /**
   * Crea una nueva instancia del cliente SmartFetch.
   *
   * @param options - Opciones de configuración global del cliente.
   */
  constructor(options: SmartFetchClientOptions = {}) {
    this.timeoutMs = options.timeoutMs ?? 5000;
    this.retries = options.retries ?? 0;
    this.retryDelayMs = options.retryDelayMs ?? 250;
    this.baseUrl = options.baseUrl;
    this.defaultHeaders = new Headers(options.headers ?? {});
  }

  /**
   * Ejecuta una solicitud HTTP genérica con soporte para reintentos y timeout.
   *
   * @template T - Tipo de dato esperado en el cuerpo de la respuesta.
   * @param url - URL relativa o absoluta del recurso.
   * @param options - Opciones de configuración para esta solicitud específica.
   * @returns Promesa que se resuelve con la respuesta parseada.
   * @throws {SmartFetchHttpError} Si la respuesta HTTP devuelve un estado no exitoso (4xx/5xx).
   * @throws {SmartFetchTimeoutError} Si la solicitud supera el tiempo máximo de espera.
   * @throws {SmartFetchError} Si ocurre un error de red o de ejecución interno.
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
   * @template T - Tipo de dato esperado en la respuesta.
   * @param url - URL relativa o absoluta del recurso.
   * @param options - Opciones de la solicitud (excluye `body` y `method`).
   * @returns Promesa que se resuelve con la respuesta parseada.
   * @throws {SmartFetchHttpError} Si la respuesta HTTP no es exitosa.
   * @throws {SmartFetchTimeoutError} Si excede el tiempo límite de espera.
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
   * @template T - Tipo de dato esperado en la respuesta.
   * @param url - URL relativa o absoluta del recurso.
   * @param options - Opciones de la solicitud, incluyendo opcionalmente el cuerpo (`body`).
   * @returns Promesa que se resuelve con la respuesta parseada.
   * @throws {SmartFetchHttpError} Si la respuesta HTTP no es exitosa.
   * @throws {SmartFetchTimeoutError} Si excede el tiempo límite de espera.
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
   * @template T - Tipo de dato esperado en la respuesta.
   * @param url - URL relativa o absoluta del recurso.
   * @param options - Opciones de la solicitud, incluyendo el cuerpo (`body`).
   * @returns Promesa que se resuelve con la respuesta parseada.
   * @throws {SmartFetchHttpError} Si la respuesta HTTP no es exitosa.
   * @throws {SmartFetchTimeoutError} Si excede el tiempo límite de espera.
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
   * @template T - Tipo de dato esperado en la respuesta.
   * @param url - URL relativa o absoluta del recurso.
   * @param options - Opciones de la solicitud, incluyendo el cuerpo (`body`).
   * @returns Promesa que se resuelve con la respuesta parseada.
   * @throws {SmartFetchHttpError} Si la respuesta HTTP no es exitosa.
   * @throws {SmartFetchTimeoutError} Si excede el tiempo límite de espera.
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
   * @template T - Tipo de dato esperado en la respuesta.
   * @param url - URL relativa o absoluta del recurso.
   * @param options - Opciones de la solicitud (excluye `body` y `method`).
   * @returns Promesa que se resuelve con la respuesta parseada.
   * @throws {SmartFetchHttpError} Si la respuesta HTTP no es exitosa.
   * @throws {SmartFetchTimeoutError} Si excede el tiempo límite de espera.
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
   * Maneja el bucle de ejecución de peticiones con reintentos exponenciales/pausados
   * en caso de fallos elegibles (red, timeouts, errores de servidor 5xx).
   *
   * @template T - Tipo de dato esperado en la respuesta.
   * @param url - URL del recurso.
   * @param method - Método HTTP.
   * @param options - Opciones de la petición.
   * @param retries - Límite máximo de reintentos permitidos.
   * @param timeoutMs - Límite de tiempo por intento en milisegundos.
   * @param retryDelayMs - Tiempo de espera entre reintentos en milisegundos.
   * @returns El contenido procesado de la respuesta exitosa.
   * @throws {unknown} Devuelve el último error capturado al agotar todos los intentos.
   */
  private async executeWithRetry<T>(
    url: string,
    method: HttpMethod,
    options: SmartFetchRequestOptions,
    retries: number,
    timeoutMs: number,
    retryDelayMs: number,
  ): Promise<T> {
    let lastError: unknown;

    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        return await this.fetchOnce<T>(url, method, options, timeoutMs);
      } catch (error) {
        lastError = error;

        if (!this.shouldRetry(error, attempt, retries)) {
          throw error;
        }

        await this.delay(retryDelayMs);
      }
    }

    throw lastError;
  }

  /**
   * Ejecuta un intento individual de petición HTTP vinculando un `AbortController`
   * para controlar el tiempo límite de espera (timeout).
   *
   * @template T - Tipo de dato esperado en la respuesta.
   * @param url - URL del recurso.
   * @param method - Método HTTP.
   * @param options - Opciones de la petición.
   * @param timeoutMs - Tiempo máximo de espera en milisegundos.
   * @returns Promesa con los datos parseados de la respuesta.
   * @throws {SmartFetchTimeoutError} Si la petición excede el tiempo configurado.
   * @throws {SmartFetchHttpError} Si la API responde con un código distinto a 2xx.
   * @throws {SmartFetchError} Si ocurre una falla de red de bajo nivel.
   */
  private async fetchOnce<T>(
    url: string,
    method: HttpMethod,
    options: SmartFetchRequestOptions,
    timeoutMs: number,
  ): Promise<T> {
    const controller = new AbortController();
    const requestInit = this.buildRequestInit(method, options);
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, timeoutMs);

    try {
      const response = await fetch(this.resolveUrl(url), {
        ...requestInit,
        signal: controller.signal,
      });
      const payload = await this.parsePayload(response);

      if (!response.ok) {
        throw new SmartFetchHttpError(
          `Request failed with status ${response.status}`,
          response.status,
          payload,
        );
      }

      return payload as T;
    } catch (error) {
      if (controller.signal.aborted) {
        throw new SmartFetchTimeoutError('Request timed out', error);
      }

      if (error instanceof SyntaxError) {
        throw error;
      }

      if (error instanceof SmartFetchError) {
        throw error;
      }

      throw new SmartFetchError('Request failed', error);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Evalúa si un fallo capturado cumple con las condiciones para ser reintentado
   * (errores de timeout, errores de red o códigos HTTP 5xx).
   *
   * @param error - Excepción o error capturado.
   * @param attempt - Número del intento actual (iniciando en 0).
   * @param retries - Cantidad máxima de reintentos permitidos.
   * @returns `true` si el fallo es reintentable; de lo contrario `false`.
   */
  private shouldRetry(
    error: unknown,
    attempt: number,
    retries: number,
  ): boolean {
    if (attempt >= retries) {
      return false;
    }

    if (error instanceof SmartFetchTimeoutError) {
      return true;
    }

    if (error instanceof SmartFetchHttpError) {
      return error.status >= 500;
    }

    if (error instanceof SmartFetchError) {
      return true;
    }

    return false;
  }

  /**
   * Pausa la ejecución asíncrona durante un período determinado.
   *
   * @param retryDelayMs - Tiempo a esperar en milisegundos.
   * @returns Promesa que se resuelve tras transcurrir el tiempo indicado.
   */
  private delay(retryDelayMs: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, retryDelayMs);
    });
  }

  /**
   * Construye el objeto `RequestInit` requerido por la Fetch API nativa,
   * combinando cabeceras por defecto y autodetectando tipos de contenido JSON o texto.
   *
   * @param method - Método HTTP utilizado.
   * @param options - Opciones enviadas en la llamada.
   * @returns Objeto preparado para pasarse a la función `fetch` global.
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
   * Normaliza el cuerpo de la petición. Si se recibe un objeto o arreglo plano,
   * lo serializa a formato JSON.
   *
   * @param body - Datos suministrados como cuerpo de la petición.
   * @returns Datos formateados como `BodyInit` o `undefined`.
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
   * Extrae y convierte el cuerpo de la respuesta HTTP según el encabezado `Content-Type`.
   *
   * @param response - Objeto `Response` entregado por la Fetch API.
   * @returns Promesa con el contenido parseado a JSON, texto plano o `null` si está vacío.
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
   * Resuelve la URL final resolviendo rutas relativas contra la `baseUrl` configurada,
   * o manteniendo la URL si es absoluta (comienza con http:// o https://).
   *
   * @param url - Ruta relativa o URL absoluta.
   * @returns URL completa y formateada.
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