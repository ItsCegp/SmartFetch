/**
 * Error base del cual heredan todas las excepciones personalizadas del cliente SmartFetch.
 * Permite capturar cualquier error producido por la librería mediante `instanceof SmartFetchError`.
 */
export class SmartFetchError extends Error {
  /**
   * Causa subyacente del error (por ejemplo, el error nativo de Fetch o un fallo de red).
   */
  public readonly cause?: unknown;

  /**
   * Crea una nueva instancia de `SmartFetchError`.
   *
   * @param message - Mensaje descriptivo del error.
   * @param cause - Causa original u objeto de error subyacente.
   */
  constructor(
    message: string,
    cause?: unknown,
  ) {
    super(message);
    this.name = 'SmartFetchError';
    this.cause = cause;
  }
}

/**
 * Excepción lanzada cuando una solicitud excede el tiempo máximo de espera (`timeoutMs`)
 * configurado a nivel de cliente o de petición individual.
 */
export class SmartFetchTimeoutError extends SmartFetchError {
  /**
   * Crea una nueva instancia de `SmartFetchTimeoutError`.
   *
   * @param message - Mensaje explicativo del timeout (por defecto: `'Request timed out'`).
   * @param cause - Excepción o señal de aborto que desencadenó el tiempo de espera.
   */
  constructor(message = 'Request timed out', cause?: unknown) {
    super(message, cause);
    this.name = 'SmartFetchTimeoutError';
  }
}

/**
 * Excepción lanzada cuando la API remota responde con un estado HTTP no exitoso (fuera del rango 2xx).
 */
export class SmartFetchHttpError extends SmartFetchError {
  /**
   * Código de estado HTTP devuelto por el servidor (ej. 400, 404, 500).
   */
  public readonly status: number;

  /**
   * Crea una nueva instancia de `SmartFetchHttpError`.
   *
   * @param message - Mensaje descriptivo del fallo de la solicitud.
   * @param status - Código de estado HTTP (ej. 404, 500).
   * @param cause - Contenido o cuerpo (*payload*) parseado de la respuesta de error, si existe.
   */
  constructor(
    message: string,
    status: number,
    cause?: unknown,
  ) {
    super(message, cause);
    this.name = 'SmartFetchHttpError';
    this.status = status;
  }
}