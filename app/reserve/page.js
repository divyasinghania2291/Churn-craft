"use client";
import { useEffect, useState } from "react";
import OrderAlerts from "./OrderAlerts";
import { Directory, Status } from "./Management";
import { money, shop } from "../menu";
import { flavors } from "../data";
const day = (ms) => new Date(ms).toISOString().slice(0, 10);
function Products({ products, run }) {
  const [edit, set] = useState(null);
  return (
    <>
      <h2>Products</h2>
      <form
        key={edit?.id || "new"}
        onSubmit={async (e) => {
          e.preventDefault();
          const f = e.currentTarget,
            d = Object.fromEntries(new FormData(f));
          if (
            await run(
              {
                op: "product",
                id: edit?.id,
                name: d.name,
                description: d.description,
                price: Number(d.price),
                art: Number(d.art),
              },
              "Product saved",
            )
          ) {
            set(null);
            f.reset();
          }
        }}
      >
        <label>
          Name
          <input
            required
            name="name"
            maxLength={80}
            defaultValue={edit?.name}
          />
        </label>
        <label>
          Description
          <input
            name="description"
            maxLength={240}
            defaultValue={edit?.description}
          />
        </label>
        <label>
          Price (₹)
          <input
            required
            name="price"
            type="number"
            min=".01"
            max="9999.99"
            step=".01"
            defaultValue={edit ? edit.price : 4.79}
          />
        </label>
        <label>
          Artwork
          <select name="art" defaultValue={edit?.art}>
            {flavors.map(([n], i) => (
              <option key={i} value={i}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button>{edit ? "Save changes" : "Add product"}</button>
        {edit && (
          <button type="button" onClick={() => set(null)}>
            Cancel
          </button>
        )}
      </form>
      {products.map((p) => (
        <div className="line" key={p.id}>
          <img src={"/c" + p.art + ".webp"} alt="" />
          <div>
            <b>{p.name}</b>
            <p>{p.description}</p>
          </div>
          {money(Math.round(p.price * 100))}
          <button
            onClick={() => {
              set(p);
              window.scrollTo(0, 0);
            }}
          >
            Edit
          </button>
          <button
            onClick={async () => {
              if (
                confirm("Remove " + p.name + " from the menu?") &&
                (await run({ op: "remove", id: p.id }, "Removed from menu"))
              )
                set(null);
            }}
          >
            Remove
          </button>
        </div>
      ))}
    </>
  );
}
function Cart({ products, id, run }) {
  const [qty, set] = useState({});
  const items = products
    .filter((p) => qty[p.id])
    .map((p) => ({
      id: p.id,
      cents: Math.round(p.price * 100),
      quantity: qty[p.id],
    }));
  return (
    <details>
      <summary>Order from the menu</summary>
      {products.map((p) => (
        <label className="line" key={p.id}>
          <img src={"/c" + p.art + ".webp"} alt="" />
          <div>{p.name}</div>
          {money(Math.round(p.price * 100))}
          <select
            value={qty[p.id] || 0}
            onChange={(e) => set({ ...qty, [p.id]: Number(e.target.value) })}
          >
            {Array.from({ length: 21 }, (_, i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
      ))}
      <button
        disabled={!items.length}
        onClick={() => run({ op: "order", id, items }, "Order placed")}
      >
        Place order ·{" "}
        {money(items.reduce((a, i) => a + i.quantity * i.cents, 0))}
      </button>
    </details>
  );
}
export default function Reserve() {
  const [data, set] = useState(null),
    [busy, lock] = useState(false),
    [msg, notify] = useState(""),
    [tab, change] = useState("orders");
  async function load() {
    const [dashboard, menu] = await Promise.all([
      shop({ op: "dashboard" }),
      shop(),
    ]);
    set({ ...dashboard, ...menu });
  }
  function fail(e) {
    if (e.status === 401) location.replace("/account");
    else notify(e.message);
  }
  useEffect(() => {
    load().catch(fail);
  }, []);
  async function run(action, text) {
    if (busy) return false;
    lock(true);
    notify("");
    try {
      const r = action ? await shop(action) : null;
      await load();
      notify(r?.table ? "Reserved · Table " + r.table : text);
      return true;
    } catch (e) {
      if (action?.op === "status" && e.status === 409) {
        await load().catch(fail);
        notify(
          "This order changed on another dashboard. Check its current status.",
        );
      } else fail(e);
      return false;
    } finally {
      lock(false);
    }
  }
  const staff = data && data.role !== "user";
  useEffect(() => {
    if (!staff || busy) return;
    let active = true,
      pending = false;
    const poll = async () => {
      if (pending) return;
      pending = true;
      try {
        const fresh = await shop({ op: "dashboard" });
        if (active) set((old) => ({ ...old, ...fresh }));
      } catch (e) {
        if (active) fail(e);
      } finally {
        pending = false;
      }
    };
    const timer = setInterval(poll, 4000);
    window.addEventListener("focus", poll);
    document.addEventListener("visibilitychange", poll);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", poll);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [staff, busy]);
  return (
    <main className="desk">
      <div className="service">
        <nav>
          <a href="/">← Churn & Craft</a>
          <a href="/account">My account</a>
        </nav>
        <small>Churn & Craft　/　{data?.role || "Table service"}</small>
        <h1>{staff ? data.role + " dashboard" : "Reserve a table"}</h1>
        {staff && (
          <OrderAlerts bookings={data.bookings} busy={busy} run={run} />
        )}
        <div role="status">{msg}</div>
        {!data ? (
          <button onClick={() => run(null, "")}>
            {msg ? "Retry" : "Loading…"}
          </button>
        ) : (
          <fieldset disabled={busy}>
            {data.role === "admin" && (
              <div className="tabs">
                {["orders", "products", "users", "tables"].map((t) => (
                  <button
                    aria-pressed={tab === t}
                    key={t}
                    onClick={() => {
                      change(t);
                      notify("");
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
            {tab === "users" || tab === "tables" ? (
              <Directory key={tab} tab={tab} />
            ) : tab === "products" ? (
              <Products products={data.products} run={run} />
            ) : (
              <>
                {!staff && (
                  <>
                    <a href="/order" className="action">
                      Order takeaway or delivery →
                    </a>
                    <p>One-hour tables · Times in UTC · Pay at the table</p>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const d = new FormData(e.currentTarget);
                        run(
                          {
                            op: "reserve",
                            time:
                              d.get("date") + "T" + d.get("hour") + ":00:00Z",
                            guests: Number(d.get("guests")),
                          },
                          "Reserved",
                        );
                      }}
                    >
                      <label>
                        Date
                        <input
                          name="date"
                          required
                          type="date"
                          min={day(Date.now())}
                          max={day(Date.now() + 90 * 86400000)}
                        />
                      </label>
                      <label>
                        Time
                        <select name="hour">
                          {Array.from({ length: 9 }, (_, i) => (
                            <option key={i} value={12 + i}>
                              {12 + i}:00
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Guests
                        <select name="guests" defaultValue="2">
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <option key={n}>{n}</option>
                          ))}
                        </select>
                      </label>
                      <button>Reserve a table</button>
                    </form>
                  </>
                )}
                <div className="line">
                  <div>
                    <h2>
                      {staff
                        ? "Orders & reservations"
                        : "My orders & reservations"}
                    </h2>
                  </div>
                  <button onClick={() => run(null, "Updated")}>Refresh</button>
                </div>
                {!data.bookings.length && <p>No orders or reservations yet.</p>}
                {data.bookings.map((b) => (
                  <div className="ticket" key={b.id}>
                    <strong>{b.table ? "Table " + b.table : b.channel}</strong>{" "}
                    {b.order && <b> · #{b.order.slice(0, 8)} · Cash</b>}
                    <p>
                      {b.guests
                        ? b.guests + " guests · Reserved for "
                        : "Placed "}
                      {new Date(b.time || b.placed).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}{" "}
                      IST
                    </p>
                    {b.name && (
                      <p>
                        {b.name} · <a href={"tel:+91" + b.phone}>{b.phone}</a>
                      </p>
                    )}
                    {b.address && <p>{b.address}</p>}
                    {b.order ? (
                      <>
                        {b.items.map((i, k) => (
                          <div className="line" key={k}>
                            <div>
                              {i.quantity} × {i.name}
                            </div>
                            {money(i.quantity * i.cents)}
                          </div>
                        ))}
                        <div className="line">
                          <div>
                            <b>
                              Total{" "}
                              {money(
                                b.items.reduce(
                                  (a, i) => a + i.quantity * i.cents,
                                  0,
                                ),
                              )}
                            </b>{" "}
                            · {b.status} · {b.paid ? "Paid" : "Unpaid"}
                          </div>
                          {staff && <Status b={b} run={run} />}
                          {staff &&
                            b.status !== "Pending" &&
                            b.status !== "Cancelled" &&
                            !b.paid && (
                              <button
                                onClick={() =>
                                  confirm(
                                    "Confirm cash collected for order #" +
                                      b.order.slice(0, 8) +
                                      "?",
                                  ) &&
                                  run(
                                    { op: "pay", id: b.order },
                                    "Payment recorded",
                                  )
                                }
                              >
                                Mark paid
                              </button>
                            )}
                        </div>
                      </>
                    ) : staff ? (
                      <p>Awaiting order</p>
                    ) : Date.parse(b.time) + 3600000 > Date.now() ? (
                      <Cart id={b.id} run={run} products={data.products} />
                    ) : (
                      <p>Reservation ended</p>
                    )}
                  </div>
                ))}
              </>
            )}
          </fieldset>
        )}
      </div>
    </main>
  );
}
