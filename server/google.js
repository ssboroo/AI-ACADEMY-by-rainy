import { OAuth2Client } from "google-auth-library";
export function googleClient(env) {
  const { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: secret } = env;
  if (!id && !secret) return null;
  if (!id || !secret) throw Error("Incomplete Google OAuth configuration");
  const client = new OAuth2Client(
    id,
    secret,
    (env.PUBLIC_ORIGIN || "http://localhost:3000") + "/api/google/callback",
  );
  return {
    async start(state, nonce) {
      const { codeVerifier, codeChallenge } =
        await client.generateCodeVerifierAsync();
      const url = client.generateAuthUrl({
        scope: ["openid", "email", "profile"],
        state,
        nonce,
        prompt: "select_account",
        code_challenge: codeChallenge,
        code_challenge_method: "S256",
      });
      return { url, codeVerifier };
    },
    async verify(code, codeVerifier) {
      const { tokens } = await client.getToken({ code, codeVerifier });
      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token,
        audience: id,
      });
      return ticket.getPayload();
    },
  };
}
