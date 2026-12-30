import http from 'node:http';
import https from 'node:https';
import type { IncomingMessage, ServerResponse } from 'node:http';

interface NowPlayingResult {
  supported: boolean;
  raw: string | null;
  artist: string | null;
  title: string | null;
  icyName?: string | null;
}

const REQUEST_TIMEOUT_MS = 6000;
const MAX_REDIRECTS = 4;
const MAX_BYTES_BEFORE_META = 192 * 1024; // 192 KB safety cap

function isDisallowedHost(hostname: string): boolean {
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
  // Reject IPv4 private/loopback/link-local ranges
  const ipv4 = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [, aStr, bStr] = ipv4;
    const a = Number(aStr);
    const b = Number(bStr);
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

/**
 * Decodes ICY metadata bytes: prefers valid UTF-8, falls back to Windows-1251
 * so Russian / Cyrillic radio stations display clean titles instead of mojibake.
 */
function decodeIcyBuffer(buf: Buffer): string {
  const utf8 = buf.toString('utf8');
  if (!utf8.includes('\uFFFD')) {
    return utf8;
  }
  try {
    return new TextDecoder('windows-1251').decode(buf);
  } catch {
    return buf.toString('latin1');
  }
}

function parseStreamTitle(rawMeta: string): { raw: string | null; artist: string | null; title: string | null } {
  const match = rawMeta.match(/StreamTitle='([^']*)'/i) || rawMeta.match(/StreamTitle="([^"]*)"/i);
  const raw = (match?.[1] ?? '').replace(/\0/g, '').trim();
  if (!raw || raw === '-' || raw === ' - ' || /^unknown$/i.test(raw)) {
    return { raw: null, artist: null, title: null };
  }

  // Split on common "Artist - Title" separators
  const separators = [' - ', ' — ', ' – '];
  for (const sep of separators) {
    const idx = raw.indexOf(sep);
    if (idx > 0 && idx < raw.length - sep.length) {
      const artist = raw.slice(0, idx).trim();
      const title = raw.slice(idx + sep.length).trim();
      if (artist && title) {
        return { raw, artist, title };
      }
    }
  }

  return { raw, artist: null, title: raw };
}

function fetchIcyMetadata(targetUrl: string, redirectsLeft = MAX_REDIRECTS): Promise<NowPlayingResult> {
  return new Promise((resolve) => {
    let parsed: URL;
    try {
      parsed = new URL(targetUrl);
    } catch {
      resolve({ supported: false, raw: null, artist: null, title: null });
      return;
    }

    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || isDisallowedHost(parsed.hostname)) {
      resolve({ supported: false, raw: null, artist: null, title: null });
      return;
    }

    const client = parsed.protocol === 'https:' ? https : http;
    let settled = false;
    const finish = (result: NowPlayingResult) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const req = client.request(
      parsed,
      {
        method: 'GET',
        headers: {
          'Icy-MetaData': '1',
          'User-Agent': 'SD-Radio/1.0 (+https://sd-radio.vercel.app)',
          Accept: '*/*',
        },
        timeout: REQUEST_TIMEOUT_MS,
      },
      (res: IncomingMessage) => {
        // Handle redirects
        const statusCode = res.statusCode ?? 0;
        const location = res.headers.location;
        if (statusCode >= 300 && statusCode < 400 && location && redirectsLeft > 0) {
          res.resume();
          req.destroy();
          const nextUrl = new URL(location, parsed).toString();
          void fetchIcyMetadata(nextUrl, redirectsLeft - 1).then(finish);
          return;
        }

        const icyNameHeader = res.headers['icy-name'];
        const icyName = Array.isArray(icyNameHeader) ? icyNameHeader[0] : icyNameHeader || null;
        const metaIntHeader = res.headers['icy-metaint'];
        const metaInt = Number(Array.isArray(metaIntHeader) ? metaIntHeader[0] : metaIntHeader);

        if (!Number.isFinite(metaInt) || metaInt <= 0) {
          res.destroy();
          req.destroy();
          finish({ supported: false, raw: null, artist: null, title: null, icyName });
          return;
        }

        const chunks: Buffer[] = [];
        let totalLength = 0;

        res.on('data', (chunk: Buffer) => {
          chunks.push(chunk);
          totalLength += chunk.length;

          // Need audio bytes up to metaInt plus 1 byte for metadata length
          if (totalLength > metaInt) {
            const combined = Buffer.concat(chunks, totalLength);
            const metaLengthByte = combined[metaInt];
            const metaLength = metaLengthByte * 16;

            if (metaLength === 0) {
              res.destroy();
              req.destroy();
              finish({ supported: true, raw: null, artist: null, title: null, icyName });
              return;
            }

            if (totalLength >= metaInt + 1 + metaLength) {
              const metaSlice = combined.subarray(metaInt + 1, metaInt + 1 + metaLength);
              const decoded = decodeIcyBuffer(metaSlice);
              const parsedTitle = parseStreamTitle(decoded);
              res.destroy();
              req.destroy();
              finish({
                supported: true,
                raw: parsedTitle.raw,
                artist: parsedTitle.artist,
                title: parsedTitle.title,
                icyName,
              });
              return;
            }
          }

          if (totalLength > Math.max(metaInt + 4096, MAX_BYTES_BEFORE_META)) {
            res.destroy();
            req.destroy();
            finish({ supported: true, raw: null, artist: null, title: null, icyName });
          }
        });

        res.on('end', () => finish({ supported: false, raw: null, artist: null, title: null, icyName }));
        res.on('error', () => finish({ supported: false, raw: null, artist: null, title: null, icyName }));
      }
    );

    req.on('timeout', () => {
      req.destroy();
      finish({ supported: false, raw: null, artist: null, title: null });
    });

    req.on('error', () => {
      finish({ supported: false, raw: null, artist: null, title: null });
    });

    req.end();
  });
}

export default async function handler(req: IncomingMessage & { query?: Record<string, string | string[]> }, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  let streamUrl = '';
  if (req.query?.url) {
    streamUrl = Array.isArray(req.query.url) ? req.query.url[0] : req.query.url;
  } else if (req.url) {
    const parsed = new URL(req.url, 'http://localhost');
    streamUrl = parsed.searchParams.get('url') ?? '';
  }

  if (!streamUrl) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Missing url parameter' }));
    return;
  }

  const result = await fetchIcyMetadata(streamUrl);
  res.setHeader('Cache-Control', 'public, s-maxage=12, stale-while-revalidate=8');
  res.statusCode = 200;
  res.end(JSON.stringify(result));
}
