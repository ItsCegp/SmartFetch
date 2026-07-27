# 🚀 SmartFetch

Una librería HTTP cliente ligera, moderna y resiliente construida sobre la **Fetch API** nativa para Node.js y navegadores. Diseñada con TypeScript, ofrece reintentos automáticos, tiempos de espera (*timeouts*), resolución inteligente de URLs y un manejo de errores fuertemente tipado.

---

## ✨ Características Principales

* 🔄 **Reintentos Automáticos:** Configura reintentos para fallos de red o errores de servidor (`5xx`).
* ⏱️ **Soporte de Timeout:** Cancela peticiones colgadas mediante `AbortController` automáticamente.
* 🌐 **Base URL Integrada:** Prefija rutas relativas manteniendo soporte para URLs absolutas externas.
* 🧠 **Parseo Inteligente:** Maneja automáticamente JSON, texto plano y respuestas sin contenido (`204 No Content`).
* 🚨 **Errores Tipados:** Clases de error específicas (`SmartFetchHttpError`, `SmartFetchTimeoutError`) para captura fina.
* 📦 **Cero Dependencias Externas:** Basado exclusivamente en APIs nativas de JavaScript/TypeScript.

---

## 📦 Instalación y Compilación

Instala las dependencias del proyecto:

```bash
npm install


🧪 Pruebas
Para ejecutar la suite de pruebas unitarias e integración:

Bash
npm test