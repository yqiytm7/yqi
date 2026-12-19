// The same YQI also opens from GitHub Pages (older installs and the Android app). That address has no server,
// so its pages call this one. Only that address is let in; every call still needs its own sign-in token.
const OK = ["https://yqiytm7.github.io"];
export async function onRequest({ request, next }) {
  const o = request.headers.get("origin") || "";
  if (!OK.includes(o)) return next();
  const set = h => { h.set("access-control-allow-origin", o); h.append("vary", "Origin"); return h; };
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: set(new Headers({
    "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "access-control-allow-headers": request.headers.get("access-control-request-headers") || "authorization, content-type, x-file-type",
    "access-control-max-age": "86400" })) });
  const r = await next();
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: set(new Headers(r.headers)) });
}
