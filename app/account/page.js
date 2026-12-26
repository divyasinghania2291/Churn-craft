"use client";
import { useEffect, useState } from "react";
export default function Account() {
  const [user, setUser] = useState(null),
    [register, toggle] = useState(false),
    [error, message] = useState(""),
    [busy, setBusy] = useState(true);
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then(setUser)
      .catch(() => message("Unable to load account"))
      .finally(() => setBusy(false));
  }, []);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    message("");
    try {
      const response = await fetch(
        "/api/auth/" + (user ? "logout" : register ? "register" : "login"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            Object.fromEntries(new FormData(e.currentTarget)),
          ),
        },
      );
      const body = await response.json();
      if (response.ok)
        location.assign(
          user
            ? "/"
            : new URLSearchParams(location.search).get("next") === "order"
              ? "/order"
              : "/reserve",
        );
      else message(body.error || "Please try again.");
    } catch {
      message("Unable to reach the account service.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "var(--cream)",
      }}
    >
      <div style={{ width: "min(90vw,420px)", textAlign: "center" }}>
        <a href="/">← Churn & Craft</a>
        <h1 style={{ fontSize: 54, color: "var(--blue)" }}>
          {user ? "Account" : register ? "Join Churn & Craft" : "Sign in"}
        </h1>
        <form
          onSubmit={submit}
          style={{ display: "grid", gap: 16, padding: 28, borderRadius: 24 }}
        >
          {user ? (
            <div>
              <a href="/reserve">Open dashboard →</a>
              <p>
                {user.email} · {user.role}
              </p>
            </div>
          ) : (
            <>
              <input
                required
                type="email"
                name="email"
                placeholder="Email"
                aria-label="Email"
                autoComplete="email"
                style={{ width: "100%", padding: 12 }}
              />
              <input
                required
                type="password"
                name="password"
                minLength={12}
                autoComplete={register ? "new-password" : "current-password"}
                placeholder="Password (12+ characters)"
                aria-label="Password"
                style={{ width: "100%", padding: 12 }}
              />
            </>
          )}
          <button disabled={busy} className="pill">
            {user ? "Sign out" : register ? "Create account" : "Sign in"}
          </button>
          {error && <p role="alert">{error}</p>}
        </form>
        {!user && (
          <button
            disabled={busy}
            style={{ marginTop: 18 }}
            onClick={() => {
              toggle(!register);
              message("");
            }}
          >
            {register ? "Already registered? Sign in" : "Create an account"}
          </button>
        )}
      </div>
    </main>
  );
}
