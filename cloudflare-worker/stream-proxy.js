/**
 * SD-Radio — Cloudflare Worker HTTP Audio Stream Proxy
 *
 * Streams legacy HTTP radio stations over HTTPS so browsers don't block them
 * as mixed content when SD-Radio is hosted on HTTPS (e.g. Vercel).
 *
 * Usage:
 *   https://sd-radio-proxy.<your-subdomain>.workers.dev/?url=http://example.com/stream
 *
 * Deploy free on Cloudflare Workers:
 *   dash.cloudflare.com -> Workers & Pages -> Create -> Start with Hello World! -> Edit code -> Paste & Deploy
 */

function isDisallowedHost(hostname) {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4 = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    ) {
      return true;
    }
  }
  return false;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Range, Content-Type',
};

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: CORS_HEADERS });
    }

    const reqUrl = new URL(request.url);
    const targetRaw = reqUrl.searchParams.get('url');

    if (!targetRaw) {
      return new Response('SD-Radio Stream Proxy is running. Pass ?url=http://...', {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    let target;
    try {
      target = new URL(targetRaw);
    } catch {
      return new Response('Invalid URL', { status: 400, headers: CORS_HEADERS });
    }

    if (
      (target.protocol !== 'http:' && target.protocol !== 'https:') ||
      isDisallowedHost(target.hostname)
    ) {
      return new Response('Disallowed stream URL', { status: 403, headers: CORS_HEADERS });
    }

    try {
      const upstream = await fetch(target.toString(), {
        method: request.method,
        headers: {
          'User-Agent': 'SD-Radio-Proxy/1.0',
          Accept: '*/*',
        },
        redirect: 'follow',
      });

      const headers = new Headers(CORS_HEADERS);
      const contentType = upstream.headers.get('content-type');
      if (contentType) headers.set('Content-Type', contentType);
      headers.set('Cache-Control', 'no-store');

      return new Response(upstream.body, {
        status: upstream.status,
        headers,
      });
    } catch (err) {
      return new Response(`Stream proxy error: ${err?.message || 'unreachable'}`, {
        status: 502,
        headers: CORS_HEADERS,
      });
    }
  },
};
