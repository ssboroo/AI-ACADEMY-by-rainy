import { createRemoteJWKSet, jwtVerify } from "jose";
import { createHash, randomBytes } from "node:crypto";
const jwks = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
export function oauth(env) {
  const {
    GOOGLE_CLIENT_ID: id,
    GOOGLE_CLIENT_SECRET: secret,
    PUBLIC_ORIGIN: origin,
  } = env;
  if (!id || !secret) return null;
  const redirect_uri = origin + "/api/google/callback";
  return {
    async start(state, nonce) {
      const codeVerifier = randomBytes(48).toString("base64url");
      const params = new URLSearchParams({
        client_id: id,
        redirect_uri,
        state,
        nonce,
        scope: "openid profile email",
        response_type: "code",
        prompt: "select_account",
        code_challenge_method: "S256",
        code_challenge: createHash("sha256")
          .update(codeVerifier)
          .digest("base64url"),
      });
      return {
        codeVerifier,
        url: "https://accounts.google.com/o/oauth2/v2/auth?" + params,
      };
    },
    async verify(code, code_verifier) {
      const r = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        redirect: "error",
        body: new URLSearchParams({
          code,
          client_id: id,
          client_secret: secret,
          redirect_uri,
          grant_type: "authorization_code",
          code_verifier,
        }),
        signal: AbortSignal.timeout(9000),
      });
      if (!r.ok) throw Error("OAuth denied");
      const { id_token } = await r.json();
      const { payload } = await jwtVerify(id_token, jwks, {
        audience: id,
        algorithms: ["RS256"],
        issuer: ["https://accounts.google.com", "accounts.google.com"],
        requiredClaims: ["exp", "iat", "sub", "nonce"],
      });
      if (payload.azp && payload.azp !== id) throw Error("Unexpected client");
      return payload;
    },
  };
}
