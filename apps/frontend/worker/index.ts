interface Env {
  ASSETS: {
    fetch(request: Request | URL | string): Promise<Response>;
  };
  BACKEND_URL: string;
}

const PROXIED_PREFIXES = ['/api/public', '/api/hero-slides', '/api/media'];

function isProxiedPath(pathname: string): boolean {
  return PROXIED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (isProxiedPath(url.pathname)) {
      const targetUrl = new URL(`${url.pathname}${url.search}`, env.BACKEND_URL);
      const headers = new Headers(request.headers);
      headers.set('X-Forwarded-Host', url.host);
      headers.set('X-Forwarded-Proto', url.protocol.replace(':', ''));

      const proxiedRequest = new Request(targetUrl.toString(), {
        method: request.method,
        headers,
        body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
        redirect: 'manual',
      });

      return fetch(proxiedRequest);
    }

    return env.ASSETS.fetch(request);
  },
};
