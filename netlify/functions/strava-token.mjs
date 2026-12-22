const STRAVA_TOKEN_URL = 'https://www.strava.com/oauth/token';
const UPSTREAM_TIMEOUT_MS = 15_000;
const MAX_BODY_BYTES = 8 * 1024;
const MAX_TOKEN_PARAM_LENGTH = 512;
const NUMERIC_CLIENT_ID_RE = /^\d{1,12}$/;

const ALLOWED_EXACT_ORIGINS = new Set([
  'https://jbfit.studio',
  'https://www.jbfit.studio',
  'https://justbelievefitness.netlify.app',
  'capacitor://localhost',
]);
const ALLOWED_NETLIFY_PREVIEW_ORIGIN_RE = /^https:\/\/[a-z0-9-]+--justbelievefitness\.netlify\.app$/i;
const ALLOWED_LOCALHOST_ORIGIN_RE = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/i;

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const RATE_LIMIT_MAX_KEYS = 2048;
const rateLimitBuckets = new Map();

const JSON_SECURITY_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

function getHeader(headers, targetName) {
  if (!headers || typeof headers !== 'object') return '';
  const lower = targetName.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) {
      return typeof v === 'string' ? v : Array.isArray(v) ? String(v[0] || '') : '';
    }
  }
  return '';
}

function isAllowedOrigin(origin) {
  const normalized = origin.trim();
  if (!normalized) return false;
  return (
    ALLOWED_EXACT_ORIGINS.has(normalized) ||
    ALLOWED_NETLIFY_PREVIEW_ORIGIN_RE.test(normalized) ||
    ALLOWED_LOCALHOST_ORIGIN_RE.test(normalized)
  );
}

function isRequestOriginAllowed(headers) {
  const origin = getHeader(headers, 'origin').trim();
  if (origin) {
    return isAllowedOrigin(origin);
  }
  const secFetchSite = getHeader(headers, 'sec-fetch-site').trim().toLowerCase();
  if (secFetchSite === 'cross-site') {
    return false;
  }
  return true;
}

function isJsonContentType(headers) {
  const contentType = getHeader(headers, 'content-type').trim();
  if (!contentType) return false;
  return contentType.split(';')[0].trim().toLowerCase() === 'application/json';
}

function checkRateLimit(headers) {
  const clientIp = getHeader(headers, 'x-nf-client-connection-ip').trim();
  if (!clientIp) return { allowed: true, retryAfterSec: 0 };

  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  if (!rateLimitBuckets.has(clientIp) && rateLimitBuckets.size >= RATE_LIMIT_MAX_KEYS) {
    for (const [ip, timestamps] of rateLimitBuckets) {
      const recent = timestamps.filter((t) => t > windowStart);
      if (recent.length === 0) {
        rateLimitBuckets.delete(ip);
      } else {
        rateLimitBuckets.set(ip, recent);
      }
      if (rateLimitBuckets.size < RATE_LIMIT_MAX_KEYS) break;
    }
    if (rateLimitBuckets.size >= RATE_LIMIT_MAX_KEYS) {
      const oldestKey = rateLimitBuckets.keys().next().value;
      if (oldestKey !== undefined) rateLimitBuckets.delete(oldestKey);
    }
  }

  const prev = rateLimitBuckets.get(clientIp) || [];
  const recent = prev.filter((t) => t > windowStart);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitBuckets.set(clientIp, recent);
    const retryAfterSec = Math.max(1, Math.ceil((recent[0] + RATE_LIMIT_WINDOW_MS - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  rateLimitBuckets.set(clientIp, recent);
  return { allowed: true, retryAfterSec: 0 };
}

export function __resetRateLimiterForTests() {
  rateLimitBuckets.clear();
}

function parseJsonObjectBody(rawBody) {
  try {
    const parsed = JSON.parse(rawBody || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function handler(event) {
  if (event.httpMethod === 'GET') {
    const envClientId = process.env.STRAVA_CLIENT_ID || process.env.VITE_STRAVA_CLIENT_ID || '';
    const hasServerSecret = Boolean(process.env.STRAVA_CLIENT_SECRET);
    return {
      statusCode: 200,
      headers: JSON_SECURITY_HEADERS,
      body: JSON.stringify({ clientId: envClientId, hasServerSecret }),
    };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
      body: 'Method Not Allowed',
    };
  }

  if (!isRequestOriginAllowed(event.headers)) {
    return {
      statusCode: 403,
      headers: JSON_SECURITY_HEADERS,
      body: JSON.stringify({ error: 'Origin not allowed.' }),
    };
  }

  if (!isJsonContentType(event.headers)) {
    return {
      statusCode: 415,
      headers: JSON_SECURITY_HEADERS,
      body: JSON.stringify({ error: 'Content-Type must be application/json.' }),
    };
  }

  const rate = checkRateLimit(event.headers);
  if (!rate.allowed) {
    return {
      statusCode: 429,
      headers: { ...JSON_SECURITY_HEADERS, 'Retry-After': String(rate.retryAfterSec) },
      body: JSON.stringify({ error: 'Too many requests. Please wait a moment and try again.' }),
    };
  }

  const rawBody = typeof event.body === 'string' ? event.body : '';
  if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
    return {
      statusCode: 413,
      headers: JSON_SECURITY_HEADERS,
      body: JSON.stringify({ error: 'Request body exceeds maximum allowed size.' }),
    };
  }

  const payload = parseJsonObjectBody(rawBody);
  if (!payload) {
    return {
      statusCode: 400,
      headers: JSON_SECURITY_HEADERS,
      body: JSON.stringify({ error: 'Invalid JSON request body.' }),
    };
  }

  try {
    const serverClientId = (
      process.env.STRAVA_CLIENT_ID ||
      process.env.VITE_STRAVA_CLIENT_ID ||
      ''
    ).trim();
    const serverClientSecret = (process.env.STRAVA_CLIENT_SECRET || '').trim();

    const reqClientId = String(payload.client_id || '').trim();
    const reqClientSecret = String(payload.client_secret || '').trim();

    const clientId = reqClientId || serverClientId;
    const isPersonalClientId = Boolean(reqClientId && reqClientId !== serverClientId);
    const clientSecret = isPersonalClientId
      ? reqClientSecret
      : reqClientSecret || serverClientSecret;

    if (!clientId || !clientSecret) {
      return {
        statusCode: 400,
        headers: JSON_SECURITY_HEADERS,
        body: JSON.stringify({
          error: isPersonalClientId
            ? 'Enter your Strava Client Secret alongside your personal Strava Client ID in Strava Settings.'
            : 'Missing Strava Client ID or Client Secret. Enter both from strava.com/settings/api in Strava Settings.',
        }),
      };
    }

    if (!NUMERIC_CLIENT_ID_RE.test(clientId)) {
      return {
        statusCode: 400,
        headers: JSON_SECURITY_HEADERS,
        body: JSON.stringify({ error: 'Invalid Strava Client ID format.' }),
      };
    }

    if (payload.grant_type !== 'refresh_token' && payload.grant_type !== 'authorization_code') {
      return {
        statusCode: 400,
        headers: JSON_SECURITY_HEADERS,
        body: JSON.stringify({ error: 'Unsupported OAuth grant_type.' }),
      };
    }

    let body;
    if (payload.grant_type === 'refresh_token') {
      const refreshToken = typeof payload.refresh_token === 'string' ? payload.refresh_token.trim() : '';
      if (!refreshToken || refreshToken.length > MAX_TOKEN_PARAM_LENGTH) {
        return {
          statusCode: 400,
          headers: JSON_SECURITY_HEADERS,
          body: JSON.stringify({ error: 'Missing or invalid Strava refresh_token.' }),
        };
      }
      body = {
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      };
    } else {
      const code = typeof payload.code === 'string' ? payload.code.trim() : '';
      if (!code || code.length > MAX_TOKEN_PARAM_LENGTH) {
        return {
          statusCode: 400,
          headers: JSON_SECURITY_HEADERS,
          body: JSON.stringify({ error: 'Missing or invalid Strava authorization code.' }),
        };
      }
      body = {
        client_id: clientId,
        client_secret: clientSecret,
        code,
        grant_type: 'authorization_code',
      };
    }

    const upstream = await fetch(STRAVA_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    const text = await upstream.text();
    return {
      statusCode: upstream.status,
      headers: JSON_SECURITY_HEADERS,
      body: text,
    };
  } catch {
    return {
      statusCode: 500,
      headers: JSON_SECURITY_HEADERS,
      body: JSON.stringify({ error: 'Unexpected Strava token proxy error.' }),
    };
  }
}
