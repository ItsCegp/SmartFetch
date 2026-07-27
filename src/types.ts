/**
 * Métodos HTTP soportados por la librería SmartFetch.
 */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * Opciones de configuración global para instanciar el cliente SmartFetch.
 */
export interface SmartFetchClientOptions {
  /**
   * Tiempo máximo de espera en milisegundos para una solicitud antes de abortar.
   * @default 5000
   */
  timeoutMs?: number;

  /**
   * Número máximo de reintentos adicionales tras un fallo (errores 5xx, timeout o red)[cite: 1].
   * Un valor de 0 equivale a realizar únicamente el intento inicial[cite: 1].
   * @default 0
   */
  retries?: number;

  /**
   * Tiempo de espera en milisegundos entre cada reintento[cite: 1].
   * @default 250
   */
  retryDelayMs?: number;

  /**
   * URL base opcional para prefijar en las peticiones con rutas relativas[cite: 1].
   * Ejemplo: `'https://api.ejemplo.com/v1'`
   */
  baseUrl?: string;

  /**
   * Encabezados HTTP predeterminados que se enviarán en todas las solicitudes[cite: 1].
   */
  headers?: HeadersInit;
}

/**
 * Opciones específicas para personalizar una solicitud individual en SmartFetch[cite: 1].
 * Permite sobrescribir la configuración global definida a nivel de cliente[cite: 1].
 */
export interface SmartFetchRequestOptions
  extends Omit<RequestInit, 'body' | 'method' | 'signal'> {
  /**
   * Método HTTP a utilizar en la petición[cite: 1].
   * @default 'GET'
   */
  method?: HttpMethod;

  /**
   * Sobrescribe el tiempo máximo de espera (en milisegundos) para esta solicitud específica[cite: 1].
   */
  timeoutMs?: number;

  /**
   * Sobrescribe la cantidad de reintentos para esta solicitud específica[cite: 1].
   */
  retries?: number;

  /**
   * Sobrescribe el tiempo de espera (en milisegundos) entre reintentos para esta solicitud específica[cite: 1].
   */
  retryDelayMs?: number;

  /**
   * Cuerpo de la solicitud[cite: 1]. Admite tipos nativos de la Fetch API (`FormData`, `Blob`, etc.),
   * cadenas de texto o estructuras serializables como Objetos y Arreglos (convertidos a JSON automáticamente)[cite: 1].
   */
  body?: BodyInit | Record<string, unknown> | Array<unknown> | null;
}