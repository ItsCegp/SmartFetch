# SmartFetch

SmartFetch es una librería HTTP ligera desarrollada en TypeScript sobre la **Fetch API** nativa. Proporciona una interfaz sencilla para realizar solicitudes HTTP con soporte integrado para reintentos, tiempos de espera y manejo de errores tipado.

## Características

* Métodos `GET`, `POST`, `PUT`, `PATCH` y `DELETE`.
* Reintentos automáticos ante errores de red y respuestas `5xx`.
* Cancelación de solicitudes mediante `AbortController`.
* Configuración de URL base y encabezados predeterminados.
* Procesamiento automático de respuestas JSON, texto y `204 No Content`.
* Errores personalizados para respuestas HTTP y tiempos de espera.
* Sin dependencias externas en tiempo de ejecución.

## Instalación

```bash
npm install
```

## Compilación

```bash
npm run build
```

## Pruebas

```bash
npm test
```

Las pruebas cubren las operaciones HTTP principales, reintentos, errores de red, tiempos de espera, encabezados y distintos tipos de respuesta.
