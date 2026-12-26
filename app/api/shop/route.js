import bcrypt from "bcryptjs";
import { read, refreshSession } from "../../../utils/session";
import { NextResponse } from "next/server";
import { rpc } from "../../../utils/api.mjs";
const send = (data, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private,no-store" },
  });
const error = (error, status) => send({ error }, status);
export async function GET() {
  try {
    return send((await rpc("menu", {}))[0]);
  } catch {
    return error("Menu unavailable", 503);
  }
}
export async function POST(req) {
  if (
    req.headers.get("sec-fetch-site") === "cross-site" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return error("Forbidden", 403);
  const data = await req.json().catch(() => null);
  const op = data?.op;
  if (
    ![
      "dashboard",
      "product",
      "remove",
      "reserve",
      "order",
      "checkout",
      "guest",
      "users",
      "create_user",
      "set_role",
      "tables",
      "status",
      "lookup",
      "pay",
    ].includes(op)
  )
    return error("Invalid request", 400);
  try {
    const guest = ["guest", "lookup"].includes(op);
    const user = guest ? null : await read(req);
    if (!user && !guest) return error("Sign in to continue", 401);
    if (
      ([
        "product",
        "remove",
        "users",
        "create_user",
        "set_role",
        "tables",
      ].includes(op) &&
        user.role !== "admin") ||
      (["status", "pay"].includes(op) &&
        !["staff", "admin"].includes(user.role))
    )
      return error("Forbidden", 403);
    if (
      ["order", "checkout", "guest"].includes(op) &&
      (!Array.isArray(data.items) ||
        !data.items.length ||
        data.items.length > 100 ||
        data.items.some(
          (i) =>
            !Number.isInteger(i?.quantity) || i.quantity < 1 || i.quantity > 20,
        ))
    )
      return error("Check quantities", 400);
    if (
      op === "status" &&
      (data.status === "Pending" ||
        (data.previous === "Pending" &&
          !["Accepted", "Cancelled"].includes(data.status)))
    )
      return error("Accept the order before changing its status.", 409);
    const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
    if (guest && !uuid.test(data.token))
      return error("Invalid table link", 400);
    if (["checkout", "guest"].includes(op) && !uuid.test(data.request))
      return error("Missing order reference", 400);
    if (["create_user", "set_role"].includes(op)) {
      if (!["admin", "staff", "user"].includes(data.role))
        return error("Invalid role", 400);
      let payload;
      if (op === "create_user") {
        const email =
          typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
        if (
          email.length > 254 ||
          !/^\S+@[^\s@]+\.[^\s@]+$/.test(email) ||
          email.split("@").length !== 2
        )
          return error("Enter a valid email.", 400);
        if (
          typeof data.password !== "string" ||
          data.password.length < 12 ||
          Buffer.byteLength(data.password) > 72
        )
          return error(
            "Use at least 12 characters and no more than 72 bytes.",
            400,
          );
        payload = { email, hash: await bcrypt.hash(data.password, 12) };
      } else {
        if (!uuid.test(data.id) || data.id === user.id)
          return error("Choose another account.", 403);
        payload = { id: data.id, previous: data.previous };
      }
      const [account] = await rpc(op, {
        ...payload,
        role: data.role,
        sid: user.sid,
      });
      if (!account || account.error)
        return error(
          account?.error ||
            "Role changed elsewhere. Reload Users and try again.",
          409,
        );
      return await refreshSession(send(account), user);
    }
    const [result] = await rpc(op, { ...data, sid: user?.sid });
    if (!result || result.error)
      return error(result?.error || "Record changed. Refresh and retry.", 409);
    return guest ? send(result) : await refreshSession(send(result), user);
  } catch (e) {
    return e.message.endsWith("400")
      ? error("Check your entries and refresh menu prices.", 400)
      : error("Service unavailable. Please refresh.", 503);
  }
}
