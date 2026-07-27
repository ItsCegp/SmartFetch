/**
 * SmartFetch - Cliente HTTP extensible, resiliente y ligero para TypeScript / JavaScript.
 *
 * Expone la API pública completa del paquete incluyendo el cliente principal,
 * las clases de errores personalizados y todas las interfaces de configuración.
 *
 * @module SmartFetch
 */

// Cliente principal
export { SmartFetchClient } from './client';

// Clases de error
export {
  SmartFetchError,
  SmartFetchHttpError,
  SmartFetchTimeoutError,
} from './errors';

// Tipos e Interfaces
export type {
  HttpMethod,
  SmartFetchClientOptions,
  SmartFetchRequestOptions,
} from './types';