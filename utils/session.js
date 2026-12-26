import { rpc } from "./api.mjs";
import { SignJWT, jwtVerify } from "jose";
import { sql } from "./db.mjs";
const name = "cf_session";
const issuer = "coldfront";
function key() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
    throw Error("JWT_SECRET missing");
  return new TextEncoder().encode(process.env.JWT_SECRET);
}
export async function read(request) {
  const token = request.cookies.get(name)?.value;
  if (!token) return null;
  const secret = key();
  const verified = await jwtVerify(token, secret, {
    issuer,
    audience: "web",
    algorithms: ["HS256"],
    requiredClaims: ["exp", "sub", "jti"],
  }).catch(() => null);
  if (!verified) return null;
  const { sub, jti, exp } = verified.payload;
  const [row] = process.env.COLDFRONT_API_KEY
    ? await rpc("read", { sub, jti })
    : await sql`select u.id,u.email,u.role,s.id as sid,s.expires_at from coldfront_private.users u join coldfront_private.sessions s on s.user_id=u.id where u.id=${sub} and s.id=${jti} and s.expires_at>now()`;
  return row ? { ...row, exp } : null;
}
export async function issue(response, row) {
  const now = Math.floor(Date.now() / 1000);
  const exp = Math.min(now + 3600, Math.floor(row.expires_at.getTime() / 1000));
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(issuer)
    .setAudience("web")
    .setSubject(row.id)
    .setJti(row.sid)
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(key());
  response.cookies.set(name, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: exp - now,
  });
  response.headers.set("Cache-Control", "private, no-store");
}
export async function revoke(response, row) {
  if (row)
    process.env.COLDFRONT_API_KEY
      ? await rpc("logout", { sid: row.sid })
      : await sql`delete from coldfront_private.sessions where id=${row.sid}`;
  response.cookies.delete(name);
}

export async function refreshSession(response, row) {
  if (row.exp - Date.now() / 1000 < 900) await issue(response, row);
  return response;
}
