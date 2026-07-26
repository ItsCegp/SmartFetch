const http = require('node:http');
const { once } = require('node:events');

const {
  SmartFetchClient,
} = require('../dist/src/client');
const {
  SmartFetchHttpError,
  SmartFetchTimeoutError,
} = require('../dist/src/errors');

async function startServer(handler) {
  const server = http.createServer(handler);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  return {
    server,
    baseUrl: `http://127.0.0.1:${port}`,
  };
}

async function stopServer(server) {
  server.close();
  await once(server, 'close').catch(() => undefined);
}

async function readRequestBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      resolve(body);
    });
  });
}

afterEach(() => {
  jest.restoreAllMocks();
});

test('supports GET, POST, PUT, PATCH and DELETE operations', async () => {
  const { server, baseUrl } = await startServer(async (req, res) => {
    const body = await readRequestBody(req);
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ method: req.method, body }));
  });

  try {
    const client = new SmartFetchClient({ baseUrl });

    await expect(client.get('/resource')).resolves.toEqual({
      method: 'GET',
      body: '',
    });

    await expect(
      client.post('/resource', { body: { hello: 'world' } }),
    ).resolves.toEqual({
      method: 'POST',
      body: '{"hello":"world"}',
    });

    await expect(
      client.put('/resource', { body: 'updated' }),
    ).resolves.toEqual({
      method: 'PUT',
      body: 'updated',
    });

    await expect(
      client.patch('/resource', { body: 'patched' }),
    ).resolves.toEqual({
      method: 'PATCH',
      body: 'patched',
    });

    await expect(client.delete('/resource')).resolves.toEqual({
      method: 'DELETE',
      body: '',
    });
  } finally {
    await stopServer(server);
  }
});

test('retries a 500 response and eventually succeeds', async () => {
  let attempts = 0;
  const { server, baseUrl } = await startServer((_req, res) => {
    attempts += 1;

    if (attempts < 2) {
      res.writeHead(500, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: false }));
      return;
    }

    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, attempts }));
  });

  try {
    const client = new SmartFetchClient({
      baseUrl,
      retries: 2,
      retryDelayMs: 1,
    });

    await expect(client.get('/retry')).resolves.toEqual({
      ok: true,
      attempts: 2,
    });
    expect(attempts).toBe(2);
  } finally {
    await stopServer(server);
  }
});

test('retries a network error', async () => {
  const fetchSpy = jest.spyOn(global, 'fetch');
  fetchSpy
    .mockRejectedValueOnce(new TypeError('fetch failed'))
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

  const client = new SmartFetchClient({ retries: 1, retryDelayMs: 1 });

  await expect(client.get('http://example.com/resource')).resolves.toEqual({
    ok: true,
  });
  expect(fetchSpy).toHaveBeenCalledTimes(2);
});

test('times out and throws a SmartFetchTimeoutError', async () => {
  const fetchSpy = jest.spyOn(global, 'fetch');
  fetchSpy.mockImplementation((_url, init = {}) => {
    return new Promise((_, reject) => {
      if (init.signal) {
        init.signal.addEventListener(
          'abort',
          () => reject(new Error('aborted')),
          { once: true },
        );
      }
    });
  });

  const client = new SmartFetchClient({ timeoutMs: 10 });

  await expect(client.get('http://example.com/slow')).rejects.toBeInstanceOf(
    SmartFetchTimeoutError,
  );
  expect(fetchSpy).toHaveBeenCalledTimes(1);
});

test('does not retry a 400 response', async () => {
  let attempts = 0;
  const { server, baseUrl } = await startServer((_req, res) => {
    attempts += 1;
    res.writeHead(400, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'bad request' }));
  });

  try {
    const client = new SmartFetchClient({
      baseUrl,
      retries: 3,
      retryDelayMs: 1,
    });

    await expect(client.get('/bad')).rejects.toBeInstanceOf(SmartFetchHttpError);
    expect(attempts).toBe(1);
  } finally {
    await stopServer(server);
  }
});

test('respects the maximum number of retries', async () => {
  let attempts = 0;
  const { server, baseUrl } = await startServer((_req, res) => {
    attempts += 1;
    res.writeHead(500, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'server error' }));
  });

  try {
    const client = new SmartFetchClient({
      baseUrl,
      retries: 2,
      retryDelayMs: 1,
    });

    await expect(client.get('/always-fails')).rejects.toBeInstanceOf(
      SmartFetchHttpError,
    );
    expect(attempts).toBe(3);
  } finally {
    await stopServer(server);
  }
});
