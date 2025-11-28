import { createServer } from 'node:http';
import { URL } from 'node:url';

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
const CLIENT_ID = process.env.CLIENT_ID || 'abaf75ac-98ce-49bf-ba57-f49229989ee6';
const API_ENDPOINT =
  'https://suez-ind.garenanow.com/game/freefire/tidy/v1/livematch/br/batch';
const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Writes a JSON response with common headers so the FE can call this proxy
 * without worrying about CORS or content-type handling.
 */
function writeJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(payload));
}

/**
 * Performs the remote API call while respecting the timeout and headers the
 * upstream expects.
 */
async function fetchLiveMatch(matchId) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const remoteUrl = `${API_ENDPOINT}?matchid=${encodeURIComponent(matchId)}`;
    const response = await fetch(remoteUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Client-ID': CLIENT_ID
      },
      signal: controller.signal
    });

    if (!response.ok) {
      const message = `Remote API failed with status ${response.status}`;
      throw new Error(message);
    }

    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host}`);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  if (req.method === 'GET' && url.pathname === '/healthz') {
    return writeJson(res, 200, { status: 'ok' });
  }

  if (req.method === 'GET' && url.pathname === '/api/freefire/livematch') {
    const matchId = url.searchParams.get('matchid');

    if (!matchId) {
      return writeJson(res, 400, { error: 'Missing matchid query parameter' });
    }

    try {
      const data = await fetchLiveMatch(matchId);
      return writeJson(res, 200, data);
    } catch (error) {
      console.error('Proxy request failed', error);
      const statusCode = error.name === 'AbortError' ? 504 : 502;
      return writeJson(res, statusCode, { error: error.message });
    }
  }

  writeJson(res, 404, { error: 'Not Found' });
});

server.listen(PORT, () => {
  console.log(`Free Fire proxy listening on http://localhost:${PORT}`);
});

