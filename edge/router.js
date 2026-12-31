import { Buffer } from "node:buffer";
// Adapter for the small set of route and response methods used by installApi.
export function httpRoutes() {
  const routes = [],
    middleware = [];
  function add(method, paths, handlers) {
    for (const path of [paths].flat())
      routes.push({ method, parts: path.split("/"), handlers });
  }
  return {
    get: (p, ...h) => add("GET", p, h),
    post: (p, ...h) => add("POST", p, h),
    use(prefix, ...h) {
      if (prefix !== "/api") throw Error("Invalid prefix");
      middleware.push(...h);
    },
    async handle(request) {
      const url = new URL(request.url),
        path = url.pathname,
        segments = path.split("/"),
        params = {};
      const route = routes.find(
        (r) =>
          r.method === request.method &&
          r.parts.length === segments.length &&
          r.parts.every((part, i) =>
            part.startsWith(":") ? !!segments[i] : part === segments[i],
          ),
      );
      if (!route) return new Response(null, { status: 404 });
      route.parts.forEach((part, i) => {
        if (part.startsWith(":")) params[part.slice(1)] = segments[i];
      });
      const h = new Headers({
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer",
        "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
      });
      let response;
      function send(body, status = 200) {
        response = new Response(body, { headers: h, status });
        return response;
      }
      const res = {
        set(n, v) {
          h.set(n, v);
          return this;
        },
        json(value) {
          this.type("application/json; charset=utf-8");
          return send(JSON.stringify(value));
        },
        type(t) {
          return this.set("content-type", t);
        },
        attachment(file) {
          return this.set(
            "content-disposition",
            'attachment; filename="' + file + '"',
          );
        },
        send,
        sendStatus(code) {
          return send(null, code);
        },
        redirect(to) {
          h.set("location", to);
          return send(null, 302);
        },
        cookie(name, value, opts) {
          h.append(
            "set-cookie",
            name +
              "=" +
              value +
              "; Secure; HttpOnly; SameSite=Lax; Path=" +
              (opts.path || "/") +
              "; Max-Age=" +
              Math.floor(opts.maxAge / 1000),
          );
          return this;
        },
        clearCookie(n, o = {}) {
          return this.cookie(n, "", { ...o, maxAge: 0 });
        },
      };
      const req = {
        path,
        method: request.method,
        request,
        headers: Object.fromEntries(request.headers),
        params,
        query: Object.fromEntries(url.searchParams),
        get: (n) => request.headers.get(n),
        is: (t) =>
          request.headers
            .get("content-type")
            ?.split(";")[0]
            .trim()
            .toLowerCase() === t,
      };
      const chain = path.startsWith("/api/")
        ? [...middleware, ...route.handlers]
        : route.handlers;
      let index = 0;
      const next = async () => {
        const i = index++;
        req.path =
          path.startsWith("/api/") && i < middleware.length
            ? path.slice(4)
            : path;
        return chain[i](req, res, next);
      };
      await next();
      if (!response) throw Error("Empty response");
      return response;
    },
  };
}
export async function json(req, res, next) {
  if (req.method === "POST" && req.is("application/json")) {
    if (+req.get("content-length") > 32768) return res.sendStatus(413);
    let size = 0;
    const chunks = [];
    if (req.request.body)
      for await (const bytes of req.request.body) {
        size += bytes.byteLength;
        if (size > 32768) return res.sendStatus(413);
        chunks.push(bytes);
      }
    const raw = Buffer.concat(chunks);
    if (req.path === "/wire/webhook") {
      req.rawBody = raw;
      return next();
    }
    try {
      req.body = JSON.parse(raw.toString("utf8") || "{}");
    } catch {
      return res.sendStatus(400);
    }
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body))
      return res.sendStatus(400);
  }
  return next();
}
export function limiter(n, window = 60000) {
  const counters = new Map();
  return (req, res, next) => {
    const now = Date.now(),
      ip = req.get("cf-connecting-ip") || "unknown";
    if (counters.size >= 8192) {
      for (const [key, c] of counters)
        if (c.expires <= now) counters.delete(key);
      if (counters.size >= 8192 && !counters.has(ip))
        return res.sendStatus(429);
    }
    let c = counters.get(ip);
    if (!c || c.expires <= now) {
      c = { expires: now + window, count: 0 };
      counters.set(ip, c);
    }
    if (++c.count > n) return res.sendStatus(429);
    return next();
  };
}
export function sqlite(storage) {
  const sql = storage.sql;
  return {
    transactionSync: (fn) => storage.transactionSync(fn),
    exec: (query) => sql.exec(query),
    prepare: (query) => ({
      all: (...args) => sql.exec(query, ...args).toArray(),
      get: (...args) => sql.exec(query, ...args).toArray()[0],
      run: (...args) => {
        sql.exec(query, ...args).toArray();
        return { changes: sql.exec("SELECT changes() AS n").one().n };
      },
    }),
  };
}
