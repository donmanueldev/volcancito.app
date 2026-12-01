import { canonicalRedirect } from './redirect';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  fetch(request: Request, env: Env): Promise<Response> | Response {
    const location = canonicalRedirect(new URL(request.url));
    if (location) return Response.redirect(location, 301);
    return env.ASSETS.fetch(request);
  },
};
