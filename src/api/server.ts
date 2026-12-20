import type { IncomingMessage, ServerResponse } from 'node:http';

type Lookup = (params: URLSearchParams, method: string | undefined) => Promise<unknown> | undefined;

// A lookup starts a request only after validating its method and provider identifiers.
export function jsonHandler(lookup: Lookup) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('Content-Type', 'application/json');
    try {
      const params = new URL(req.url ?? '/', 'http://localhost').searchParams;
      const result = lookup(params, req.method);
      if (!result) {
        res.writeHead(400).end('{}');
        return;
      }
      const body = JSON.stringify(await result);
      res.setHeader(
        'Cache-Control',
        req.method === 'GET' ? 'public, max-age=60, s-maxage=300' : 'no-store',
      );
      res.end(body);
    } catch {
      res.writeHead(502).end('{}');
    }
  };
}

export function meta(html: string, property: string) {
  return html
    .split('<meta property="og:' + property + '" content="')[1]
    ?.split('"')[0]
    ?.replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&amp;', '&');
}

export async function publicPage(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000), redirect: 'error' });
  if (!response.ok) throw new Error('Page unavailable');
  return response.text();
}
