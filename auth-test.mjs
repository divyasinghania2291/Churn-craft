import assert from "node:assert/strict";
const email = crypto.randomUUID() + "@example.com",
  password = crypto.randomUUID();
let cookie = "";
async function check(action, status, pw = password) {
  const r = await fetch("http://localhost:3099/api/auth/" + action, {
    method: action === "me" ? "GET" : "POST",
    headers: { cookie, "Content-Type": "application/json" },
    body: action === "me" ? undefined : JSON.stringify({ email, password: pw }),
  });
  console.log(action, r.status);
  assert.equal(r.status, status);
  if (status === 200 && ["login", "register"].includes(action)) {
    const value = r.headers.get("set-cookie");
    assert.match(value, /HttpOnly/i);
    cookie = value.split(";")[0];
  }
}
await check("register", 200);
await check("me", 200);
await check("logout", 200);
await check("me", 401);
await check("login", 401, crypto.randomUUID());
await check("login", 200);
await check("me", 200);
