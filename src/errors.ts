/**
 * Error base generado por el cliente SmartFetch.
 */
export class SmartFetchError extends Error {
  /**
   * Crea un error base para el cliente SmartFetch.
   *
   * @param message - Mensaje de error legible para humanos.
   * @param cause - Causa subyacente del error.
   */
  constructor(
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'SmartFetchError';
  }
}

/**
 * Error generado cuando una solicitud supera el tiempo máximo de espera.
 */
export class SmartFetchTimeoutError extends SmartFetchError {
  /**
   * Crea un error para solicitudes que superan el tiempo de espera.
   *
   * @param message - Mensaje descriptivo del timeout.
   * @param cause - Error original que provocó el timeout.
   */
  constructor(message = 'Request timed out', cause?: unknown) {
    super(message, cause);
    this.name = 'SmartFetchTimeoutError';
  }
}

/**
 * Error generado cuando el servidor devuelve una respuesta HTTP no exitosa.
 */
export class SmartFetchHttpError extends SmartFetchError {
  /**
   * Crea un error para respuestas HTTP no exitosas.
   *
   * @param message - Mensaje descriptivo del error.
   * @param status - Código HTTP devuelto por el servidor.
   * @param cause - Carga útil o error subyacente que causó la falla.
   */
  constructor(
    message: string,
    public readonly status: number,
    cause?: unknown,
  ) {
    super(message, cause);
    this.name = 'SmartFetchHttpError';
  }
}