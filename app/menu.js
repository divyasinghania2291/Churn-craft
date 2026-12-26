"use client";
import { useEffect, useState } from "react";
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});
export const money = (paise) => inr.format(paise / 100);
export async function shop(data) {
  const response = await fetch(
    "/api/shop",
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : { cache: "no-store" },
  );
  const body = await response.json();
  if (!response.ok)
    throw Object.assign(new Error(body.error), { status: response.status });
  return body;
}
export function Menu() {
  const [products, set] = useState(null);
  useEffect(() => {
    shop()
      .then((x) => set(x.products))
      .catch(() => set(false));
  }, []);
  return (
    <div className="service">
      <small>Churn & Craft</small>
      <h1>Today’s menu</h1>
      <div className="menuGrid">
        {products
          ? products.map((p, i) => (
              <a
                style={{ "--lag": Math.min(i, 6) * 0.08 + "s" }}
                key={p.id}
                href="/order"
              >
                <img alt="" src={"/c" + p.art + ".webp"} />
                <div>
                  <strong>{p.name}</strong>
                  <p>{p.description}</p>
                  <b>{money(Math.round(p.price * 100))}</b>
                </div>
              </a>
            ))
          : products === null
            ? "Loading…"
            : "Menu unavailable"}
      </div>
      {products?.length === 0 && <p>No products available today.</p>}
      <a className="action" href="/order">
        Takeaway & delivery →
      </a>
    </div>
  );
}
