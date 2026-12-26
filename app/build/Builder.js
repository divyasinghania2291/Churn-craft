"use client";
import { useState, useEffect } from "react";
import { flavors as F } from "../data";
const sauces = ["None", "Cherry", "Caramel", "Vanilla", "Yuzu", "Ube"],
  colors = [
    "transparent",
    "#88162e",
    "#ce893e",
    "#fef8ef",
    "#f0b341",
    "#521973",
  ],
  extras = ["None", "Cherries", "Honeycomb", "Blackberries", "Coconut"];
const prices = [119, 109, 119, 139, 139, 109];
const cones = [
  ["Waffle", 49],
  ["Chocolate", 69],
];
const drizzlePrice = 29,
  toppingPrice = 49;
export default function Builder({ embedded = false, initial = null }) {
  const [ids, change] = useState(initial === null ? [] : [initial]),
    [d, sauce] = useState(0),
    [t, top] = useState([]),
    [cone, chooseCone] = useState(0),
    [msg, set] = useState("");
  useEffect(() => {
    if (embedded) return;
    const match = location.hash.match(
      /^#([0-5]{1,3})-([0-5])-(0|[1-4]{1,4})(?:-([01]))?$/,
    );
    if (match) {
      change([...match[1]].map(Number));
      sauce(+match[2]);
      top([...new Set([...match[3]].map(Number).filter(Boolean))]);
      chooseCone(Number(match[4] || 0));
    }
  }, [embedded]);
  useEffect(() => set(""), [ids, d, t, cone]);
  async function copy() {
    const url =
      location.origin +
      "/build#" +
      ids.join("") +
      "-" +
      d +
      "-" +
      (t.join("") || 0) +
      "-" +
      cone;
    try {
      await navigator.clipboard.writeText(url);
      set("Link copied");
    } catch {
      set(url);
    }
  }
  const lines = [
    [cones[cone][0] + " cone", cones[cone][1]],
    ...ids.map((i) => [F[i][1], prices[i]]),
    ...(d ? [[sauces[d] + " drizzle", drizzlePrice]] : []),
    ...t.map((i) => [extras[i] + " topping", toppingPrice]),
  ];
  const total = lines.reduce((sum, line) => sum + line[1], 0);
  const name =
    ids.join() === "1,4"
      ? "Electric Hour"
      : ids.map((i) => F[i][0]).join(" + ") || "Your forecast";
  return (
    <div className="builder">
      {!embedded && (
        <nav className="coneNav">
          <a href="/">← Churn & Craft</a>
          <a href="/reserve">Reserve a table →</a>
        </nav>
      )}
      <div className="preview">
        <small>Live forecast</small>
        <output className="coneTotal" aria-live="polite">
          Total ₹{total}
        </output>
        <h1 aria-live="polite">{name}</h1>
        <div className="stack">
          <img
            className={cone ? "chocolate" : ""}
            src="/waffle.webp"
            alt={cones[cone][0] + " cone"}
          />
          {ids.map((i, j) => {
            const depth = ids.length - j - 1;
            const src = "/s" + i + ".webp";
            const spots =
              depth === 0
                ? [
                    [33, 31],
                    [65, 29],
                    [48, 51],
                    [72, 60],
                  ]
                : [
                    [24, 60],
                    [55, 69],
                    [76, 56],
                    [39, 75],
                  ];
            const path =
              (depth === 0 ? "M16 37 Q46 5 87 36 M12 45 Q50 19 89 44 " : "") +
              "M15 39 C27 51 13 66 24 74 S27 51 37 49 Q43 48 43 61 Q44 73 49 66 Q51 61 52 54 Q56 45 64 52 C71 59 62 84 71 79 S74 52 87 41";
            return (
              <div
                className="coneLayer"
                key={j}
                style={{ bottom: 76 + j * 29 + "%", zIndex: 2 + j }}
              >
                <img src={src} alt={F[i][0]} />
                {d > 0 && (
                  <svg
                    className="drizzle"
                    aria-label={sauces[d] + " drizzle"}
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    style={{ color: colors[d], maskImage: "url(" + src + ")" }}
                    fill="none"
                    strokeLinecap="round"
                  >
                    <path
                      d={path}
                      stroke="#391402"
                      strokeOpacity=".4"
                      strokeWidth="6"
                      transform="translate(0 1)"
                    />
                    <path d={path} stroke="currentColor" strokeWidth="5.5" />
                    <path
                      d={path}
                      stroke="white"
                      strokeOpacity=".48"
                      strokeWidth="1"
                      transform="translate(-1 -1)"
                    />
                  </svg>
                )}
                {depth < 2 &&
                  t.length > 0 &&
                  spots.slice(0, Math.max(3, t.length)).map(([x, y], k) => {
                    const v = t[k % t.length];
                    return (
                      <img
                        key={k}
                        className="garnish"
                        style={{
                          left: x + "%",
                          top: y + "%",
                          width: (v === 1 ? 31 : 20) + "%",
                          rotate: k * 71 + depth * 31 - 24 + "deg",
                          objectPosition: "center",
                        }}
                        src={"/p" + [0, 0, 1, 4, 5][v] + ".webp"}
                        alt={extras[v]}
                      />
                    );
                  })}
              </div>
            );
          })}
        </div>
      </div>
      <div className="choices">
        <small>Choose up to three scoops</small>
        <h1>Build your own cone.</h1>
        <small>
          Cone <span>Chocolate +₹20</span>
        </small>
        <div className="row coneTypes">
          {cones.map(([label, cost], i) => (
            <button
              key={i}
              aria-pressed={i === cone}
              onClick={() => chooseCone(i)}
            >
              <img className={i ? "chocolate" : ""} alt="" src="/waffle.webp" />
              {label} · ₹{cost}
            </button>
          ))}
        </div>
        <small>
          Scoops <span>{ids.length} / 3 · Bottom to top</span>
        </small>
        <div className="grid">
          {F.map(([n], i) => (
            <button
              key={n}
              aria-pressed={ids.includes(i)}
              disabled={ids.length === 3}
              onClick={() => change([...ids, i])}
            >
              <img src={"/s" + i + ".webp"} alt="" />
              {F[i][1]}
              <b>₹{prices[i]}</b>
            </button>
          ))}
        </div>
        <div className="row">
          {ids.map((i, j) => (
            <button
              key={j}
              onClick={() => change(ids.filter((_, k) => k !== j))}
            >
              {F[i][0]}　×
            </button>
          ))}
        </div>
        <small>
          Drizzle · ₹{drizzlePrice} <span>{sauces[d]}</span>
        </small>
        <div className="row">
          {colors.map((c, i) => (
            <button
              className="dot"
              title={sauces[i]}
              key={c}
              style={{
                background: i
                  ? c
                  : "linear-gradient(135deg,white 46%,#999 47% 53%,white 54%)",
              }}
              aria-label={sauces[i]}
              aria-pressed={i === d}
              onClick={() => sauce(i)}
            />
          ))}
        </div>
        <small>
          Toppings · ₹{toppingPrice} each <span>Choose any</span>
        </small>
        <div className="row">
          {extras.map((n, i) => (
            <button
              key={n}
              aria-pressed={i ? t.includes(i) : !t.length}
              onClick={() =>
                top(
                  !i
                    ? []
                    : t.includes(i)
                      ? t.filter((x) => x !== i)
                      : [...t, i],
                )
              }
            >
              {n}
            </button>
          ))}
        </div>
        <div className="receipt">
          {lines.map(([label, cost], i) => (
            <div key={i}>
              <span>{label}</span>
              <span>₹{cost}</span>
            </div>
          ))}
          <strong>
            Total <span>₹{total}</span>
          </strong>
        </div>
        <div className="order">
          <button
            className="pill"
            onClick={() => {
              change([]);
              sauce(0);
              top([]);
              chooseCone(0);
            }}
          >
            Start over
          </button>
          <button className="pill" disabled={!ids.length} onClick={copy}>
            Copy cone link ↗
          </button>
        </div>
        <div role="status">{msg}</div>
      </div>
    </div>
  );
}
