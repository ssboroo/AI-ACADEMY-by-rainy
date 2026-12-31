const upstream =
  "https://rainy-ai-academy.ai-social-shop-cloudflare.workers.dev";
export default {
  async fetch(req) {
    const url = new URL(req.url);
    const live = url.hostname === "ai.rainy.studio";
    if (
      !live &&
      (req.method !== "GET" ||
        (url.pathname.startsWith("/api/") &&
          !["/api/state", "/api/rainy"].includes(url.pathname) &&
          !/^\/api\/rainy\/\d+\/\d+$/.test(url.pathname)))
    )
      return new Response(null, { status: 403 });
    const headers = new Headers(req.headers);
    if (!live) headers.delete("cookie");
    headers.delete("host");
    headers.delete("authorization");
    if (live) {
      const cookies = (headers.get("cookie") || "")
        .split(";")
        .map((s) => s.trim())
        .filter((s) => /^(rainy|rainy_login)=/.test(s));
      headers.delete("cookie");
      if (cookies.length) headers.set("cookie", cookies.join("; "));
    }
    headers.set("X-Academy-Site", "ai.rainy.studio");
    url.host = new URL(upstream).host;
    return fetch(
      new Request(url.href, {
        method: req.method,
        headers,
        body: req.body,
        redirect: "manual",
      }),
    );
  },
};
