import { cacheControlFor } from './cache';
import { canonicalRedirect } from './redirect';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const location = canonicalRedirect(url);
    if (location) return Response.redirect(location, 301);

    const response = await env.ASSETS.fetch(request);
    const cacheControl = cacheControlFor(url.pathname);
    if (!cacheControl || !response.ok) return response;

    const headers = new Headers(response.headers);
    headers.set('Cache-Control', cacheControl);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
