import { rpc } from "../../../../utils/api.mjs";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { sql } from "../../../../utils/db.mjs";
import { issue, read, revoke, refreshSession } from "../../../../utils/session";
const reply = (body, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const unavailable = () => reply({ error: "Account service unavailable" }, 503);
export async function GET(req, { params }) {
  if ((await params).action !== "me") return reply({}, 404);
  try {
    const row = await read(req);
    return row
      ? await refreshSession(
          reply({ id: row.id, email: row.email, role: row.role }),
          row,
        )
      : reply({}, 401);
  } catch {
    return unavailable();
  }
}
export async function POST(req, { params }) {
  const { action } = await params;
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return reply({}, 403);
  try {
    if (action === "logout") {
      const response = reply({ ok: true });
      await revoke(response, await read(req));
      return response;
    }
    if (!["register", "login"].includes(action)) return reply({}, 404);
    const data = await req.json().catch(() => null);
    const email =
      typeof data?.email === "string" ? data.email.trim().toLowerCase() : "";
    const password = data?.password;
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 254 ||
      typeof password !== "string" ||
      password.length < 12 ||
      Buffer.byteLength(password) > 72
    )
      return reply(
        {
          error:
            "Enter a valid email and a password of at least 12 characters (maximum 72 bytes).",
        },
        400,
      );
    let user;
    if (action === "register") {
      const hash = await bcrypt.hash(password, 12);
      [user] = process.env.COLDFRONT_API_KEY
        ? await rpc("register", { email, hash })
        : await sql`insert into coldfront_private.users(email,password_hash) values(${email},${hash}) on conflict(email) do nothing returning id`;
      if (!user)
        return reply({ error: "Unable to register this address." }, 409);
    } else {
      [user] = process.env.COLDFRONT_API_KEY
        ? await rpc("login", { email })
        : await sql`select id,password_hash from coldfront_private.users where email=${email}`;
      if (!user || !(await bcrypt.compare(password, user.password_hash)))
        return reply({ error: "Invalid email or password." }, 401);
    }
    const [session] = process.env.COLDFRONT_API_KEY
      ? await rpc("start", { id: user.id })
      : await sql`insert into coldfront_private.sessions(user_id) values(${user.id}) returning id as sid,expires_at`;
    const response = reply({ id: user.id, email });
    await issue(response, { id: user.id, ...session });
    return response;
  } catch {
    return unavailable();
  }
}
