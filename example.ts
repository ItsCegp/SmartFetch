import {
  SmartFetchClient,
  SmartFetchError,
  SmartFetchHttpError,
  SmartFetchTimeoutError,
} from './src/index';

// Definición del tipo de dato que esperamos recibir
interface Post {
  id: number;
  title: string;
  body: string;
  userId: number;
}

async function runExample() {
  console.log('🚀 Iniciando demostración de SmartFetch...\n');

  // 1. Instanciar el cliente con baseUrl, timeout y reintentos
  const client = new SmartFetchClient({
    baseUrl: 'https://jsonplaceholder.typicode.com',
    timeoutMs: 3000,
    retries: 2,
    retryDelayMs: 500,
    headers: {
      'X-Client-Name': 'SmartFetch-Demo',
    },
  });

  // 2. Ejemplo de petición GET con tipado genérico
  try {
    console.log('📥 1. Realizando petición GET...');
    const post = await client.get<Post>('posts/1');
    console.log('✅ Respuesta GET exitosa:');
    console.log(`   - ID: ${post.id}`);
    console.log(`   - Título: ${post.title}\n`);
  } catch (error) {
    handleError(error);
  }

  // 3. Ejemplo de petición POST enviando un cuerpo JSON
  try {
    console.log('📤 2. Realizando petición POST...');
    const newPost = await client.post<Post>('posts', {
      body: {
        title: 'Probar SmartFetch',
        body: 'Librería ligera y resiliente para peticiones HTTP.',
        userId: 1,
      },
    });
    console.log('✅ Respuesta POST exitosa:');
    console.log(`   - Creado con ID: ${newPost.id}\n`);
  } catch (error) {
    handleError(error);
  }

  // 4. Ejemplo de manejo de error (Simulando un recurso 404 Not Found)
  try {
    console.log('⚠️ 3. Simulando error HTTP 404...');
    await client.get('posts/invalid-id-999999');
  } catch (error) {
    handleError(error);
  }
}

/**
 * Función auxiliar para demostrar la captura controlada de errores personalizados.
 */
function handleError(error: unknown) {
  if (error instanceof SmartFetchHttpError) {
    console.error(`❌ [SmartFetchHttpError] Estado HTTP: ${error.status}`);
    console.error(`   Mensaje: ${error.message}`);
    console.error(`   Cuerpo devuelto:`, error.cause, '\n');
  } else if (error instanceof SmartFetchTimeoutError) {
    console.error(`⏱️ [SmartFetchTimeoutError] ${error.message}\n`);
  } else if (error instanceof SmartFetchError) {
    console.error(`🚨 [SmartFetchError] ${error.message}`);
    if (error.cause) console.error(`   Causa:`, error.cause);
    console.log('\n');
  } else {
    console.error('💥 Error inesperado no controlado:', error, '\n');
  }
}

// Ejecutar demostración
runExample();