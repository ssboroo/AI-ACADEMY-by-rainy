import { installApi } from "./api.js";
import { googleClient } from "./google.js";
import { merchant } from "./payment.js";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
export function academy(
  env = process.env,
  provider = merchant(env),
  google = googleClient(env),
) {
  const production = env.NODE_ENV === "production";
  const file = env.DB_PATH || "data/academy.db";
  if (file !== ":memory:")
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  db.exec(
    `PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;`,
  );
  const app = express();
  const limit = (n, windowMs = 60000) =>
    rateLimit({
      windowMs,
      limit: n,
      standardHeaders: "draft-7",
      legacyHeaders: false,
    });
  if (env.TRUST_PROXY === "1") app.set("trust proxy", 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          "default-src": ["'self'"],
          "script-src": ["'self'"],
          "connect-src": ["'self'"],
          "img-src": ["'self'", "data:"],
          "frame-ancestors": ["'none'"],
          "upgrade-insecure-requests": production ? [] : null,
        },
      },
      strictTransportSecurity: production ? undefined : false,
    }),
  );
  installApi({
    app,
    db,
    env,
    provider,
    google,
    limit,
    json: (req, res, next) => {
      if (req.path !== "/wire/webhook")
        return express.json({ limit: "32kb" })(req, res, next);
      return express.raw({
        type: "application/json",
        limit: "32kb",
        inflate: false,
      })(req, res, (err) => {
        if (err) return next(err);
        req.rawBody = req.body;
        req.body = {};
        next();
      });
    },
  });
  app.use("/api", (_, res) => res.sendStatus(404));
  app.use(
    "/assets",
    express.static(resolve("dist/assets"), { immutable: true, maxAge: "1y" }),
  );
  app.use(express.static(resolve("dist"), { maxAge: 0 }));
  app.use((err, req, res, next) => {
    console.error(err.name, err.code || err.status || "request failed");
    res.sendStatus([400, 413].includes(err.status) ? err.status : 500);
  });
  return { app, db };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { app, db } = academy();
  const server = app.listen(
    Number(process.env.PORT || 3000),
    process.env.HOST || "127.0.0.1",
    () => console.log("Rainy Academy ready"),
  );
  for (const sig of ["SIGINT", "SIGTERM"])
    process.on(sig, () => server.close(() => db.close()));
}
