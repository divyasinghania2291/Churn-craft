"use client";
import { useEffect, useState } from "react";
import { shop } from "../menu";
export function Directory({ tab }) {
  const [data, set] = useState(null),
    [error, msg] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      const result = await shop({ op: tab });
      if (tab === "tables") {
        const qr = await import("qrcode");
        for (const row of result.tables) {
          row.url = location.origin + "/order#" + row.token;
          row.img = await qr.toDataURL(row.url, {
            width: 600,
            margin: 4,
            errorCorrectionLevel: "M",
          });
        }
      }
      if (active) set(result[tab]);
    }
    load().catch((e) => msg(e.message));
    return () => {
      active = false;
    };
  }, [tab]);
  if (!data) return <p>{error || "Loading…"}</p>;
  if (tab === "users") return <Users users={data} set={set} />;
  return (
    <div className="qrPanel">
      <h2>Table QR codes</h2>
      <p>
        Print from your permanent website address. Anyone with a table link can
        place a guest order.
      </p>
      <button onClick={() => window.print()}>Print all tables</button>
      <div className="qrList">
        {data.map((r) => (
          <div key={r.table}>
            <small>Churn & Craft</small>
            <h2>Table {r.table}</h2>
            <img alt={"Table " + r.table + " QR"} src={r.img} />
            <b>Scan to order · Pay in cash</b>
            <nav>
              <a href={r.url}>Open menu</a>
              <a download={"Table-" + r.table + ".png"} href={r.img}>
                Download PNG
              </a>
            </nav>
          </div>
        ))}
      </div>
    </div>
  );
}
export function Status({ b, run }) {
  const choices =
    b.status === "Pending"
      ? ["Pending", "Accepted", ...(!b.paid ? ["Cancelled"] : [])]
      : [
          "Accepted",
          "Preparing",
          "Ready",
          ...(b.channel === "delivery" ? ["Out for delivery"] : []),
          "Completed",
          ...(!b.paid ? ["Cancelled"] : []),
        ];
  return (
    <select
      aria-label="Order status"
      style={{ width: "auto" }}
      value={b.status}
      onChange={(e) => {
        const status = e.target.value;
        if (status !== "Cancelled" || confirm("Cancel this order?"))
          run(
            { op: "status", previous: b.status, status, id: b.order },
            "Order updated",
          );
      }}
    >
      {choices.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}

function RoleSelect({ role = "user", label }) {
  return (
    <select aria-label={label} name="role" defaultValue={role}>
      <option value="user">User</option>
      <option value="staff">Staff</option>
      <option value="admin">Admin</option>
    </select>
  );
}
function Users({ users, set }) {
  const [busy, lock] = useState(false),
    [notice, notify] = useState("");
  async function submit(e, u) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const role = fields.role;
    if (u && role === u.role) {
      notify("Choose a different role to update " + u.email);
      return;
    }
    if (
      (u || role === "admin") &&
      !confirm(
        "Assign " +
          role +
          " access to " +
          (u?.email || fields.email) +
          "?" +
          (u ? " This signs them out of all sessions." : ""),
      )
    )
      return;
    lock(true);
    notify("");
    try {
      const result = await shop(
        u
          ? { op: "set_role", id: u.id, previous: u.role, role }
          : { op: "create_user", ...fields },
      );
      set((old) =>
        u
          ? old.map((row) => (row.id === u.id ? result : row))
          : [result, ...old],
      );
      if (!u) form.reset();
      notify(
        result.email +
          " · " +
          role +
          " " +
          (u ? "role assigned" : "account created"),
      );
    } catch (err) {
      notify(err.message);
    } finally {
      lock(false);
    }
  }
  return (
    <fieldset disabled={busy} className="userAdmin">
      <h2>Create account</h2>
      <form onSubmit={(e) => submit(e)}>
        <label>
          Email
          <input
            required
            type="email"
            name="email"
            autoComplete="off"
            maxLength={254}
          />
        </label>
        <label>
          Password
          <input
            required
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={12}
            placeholder="12+ characters"
          />
        </label>
        <label>
          Role
          <RoleSelect label="New account role" />
        </label>
        <button>Create user</button>
      </form>
      <p>
        Share the password privately. Verify the account owner before granting
        staff or admin access.
      </p>
      <div role="status">{busy ? "Saving…" : notice}</div>
      <h2>Users · {users.length}</h2>
      {users.map((u) => (
        <div className="line" key={u.id}>
          <div>
            <b>{u.email}</b>
            <p>
              {u.role} · Joined {new Date(u.joined).toLocaleDateString("en-IN")}
            </p>
          </div>
          {u.self ? (
            <b>Your account</b>
          ) : (
            <form key={u.role} onSubmit={(e) => submit(e, u)}>
              <RoleSelect role={u.role} label={"Role for " + u.email} />
              <button>Save role</button>
            </form>
          )}
        </div>
      ))}
    </fieldset>
  );
}
