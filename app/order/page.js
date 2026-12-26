"use client";
import { useEffect, useState } from "react";
import { money, shop } from "../menu";
export default function Order() {
  const [table, setTable] = useState(null),
    [channel, choose] = useState("takeaway"),
    [products, set] = useState(null),
    [qty, count] = useState({}),
    [error, msg] = useState(""),
    [busy, lock] = useState(false),
    [receipt, done] = useState(null),
    [request, reference] = useState("");
  useEffect(() => {
    async function load() {
      const hash = location.hash.slice(1);
      if (hash) {
        const { table } = await shop({ op: "lookup", token: hash });
        setTable({ id: table, token: hash });
      } else {
        const r = await fetch("/api/auth/me");
        if (r.status === 401) {
          location.replace("/account?next=order");
          return;
        }
        if (!r.ok) throw Error("Could not verify account");
      }
      reference(crypto.randomUUID());
      set((await shop()).products);
    }
    load().catch((e) =>
      msg(
        location.hash
          ? "Unable to open this table. Please scan again or ask staff."
          : e.message,
      ),
    );
  }, []);
  const items = (products || [])
    .filter((p) => qty[p.id])
    .map((p) => ({
      id: p.id,
      cents: Math.round(p.price * 100),
      quantity: qty[p.id],
    }));
  const total = money(items.reduce((n, i) => n + i.quantity * i.cents, 0));
  async function submit(e) {
    e.preventDefault();
    if (busy || !items.length) return;
    lock(true);
    msg("");
    try {
      const details = table
        ? { op: "guest", token: table.token }
        : {
            op: "checkout",
            channel,
            ...Object.fromEntries(new FormData(e.currentTarget)),
          };
      const result = await shop({ ...details, items, request });
      done(result.id);
    } catch (err) {
      if (err.status === 401) location.assign("/account?next=order");
      else msg(err.message);
    } finally {
      lock(false);
    }
  }
  const label = table
    ? "Table " + table.id
    : channel === "delivery"
      ? "Delivery"
      : "Takeaway";
  return (
    <main className="desk">
      <div className="service checkout">
        <nav>
          <a href="/">← Churn & Craft</a>
          {!table && <a href="/reserve">My orders</a>}
        </nav>
        <small>Churn & Craft · Cash only</small>
        <h1>{receipt ? "Order received" : table ? label : "Order online"}</h1>
        {receipt ? (
          <div className="ticket">
            <strong>
              {label} · #{receipt.slice(0, 8)}
            </strong>
            <p>
              Pay {total} in cash{" "}
              {table
                ? "at your table"
                : channel === "delivery"
                  ? "on delivery"
                  : "at pickup"}
              .
            </p>
            <button onClick={() => location.reload()}>New order</button>
          </div>
        ) : !products ? (
          <p>{error || "Opening menu…"}</p>
        ) : (
          <>
            {!table && (
              <div className="tabs">
                {["takeaway", "delivery"].map((c) => (
                  <button
                    key={c}
                    aria-pressed={channel === c}
                    onClick={() => choose(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
            <form onSubmit={submit}>
              <fieldset disabled={busy} style={{ width: "100%" }}>
                {!table && (
                  <div className="contactFields">
                    <label>
                      Name
                      <input
                        required
                        name="name"
                        maxLength={80}
                        autoComplete="name"
                        pattern=".*\S.*"
                      />
                    </label>
                    <label>
                      Mobile number
                      <input
                        required
                        name="phone"
                        type="tel"
                        inputMode="numeric"
                        pattern="[0-9]{10}"
                        placeholder="10 digits"
                        autoComplete="tel-national"
                      />
                    </label>
                    {channel === "delivery" && (
                      <label>
                        Delivery address
                        <input
                          required
                          name="address"
                          minLength={8}
                          maxLength={400}
                          placeholder="House, street, area, city and PIN"
                        />
                      </label>
                    )}
                  </div>
                )}
                <h2>Menu</h2>
                {products.map((p) => (
                  <div className="line" key={p.id}>
                    <img alt="" src={"/c" + p.art + ".webp"} />
                    <div>
                      <b>{p.name}</b>
                      <p>{p.description}</p>
                      {money(Math.round(p.price * 100))}
                    </div>
                    <div className="qty">
                      {[-1, 1].map((n) => (
                        <button
                          type="button"
                          key={n}
                          aria-label={(n === 1 ? "Add " : "Remove ") + p.name}
                          disabled={n === 1 ? qty[p.id] >= 20 : !qty[p.id]}
                          onClick={() =>
                            count((q) => ({ ...q, [p.id]: (q[p.id] || 0) + n }))
                          }
                        >
                          {n === 1 ? "+" : "−"}
                        </button>
                      ))}
                      <b>{qty[p.id] || 0}</b>
                    </div>
                  </div>
                ))}
                <p role="alert">{error}</p>
                <div className="checkoutBar">
                  <div>
                    <b>
                      {label} · {total}
                    </b>
                    <p>
                      {table
                        ? "Cash at table"
                        : channel === "delivery"
                          ? "Cash on delivery"
                          : "Cash at pickup"}
                    </p>
                  </div>
                  <button disabled={!items.length || busy}>
                    {busy ? "Placing…" : "Place order"}
                  </button>
                </div>
              </fieldset>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
