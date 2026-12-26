"use client";
import { useLayoutEffect, useState, useEffect } from "react";
import { flavors as F, steps as S } from "./data";
import Builder from "./build/Builder";
import { Menu } from "./menu";
const names = ["Forecasts", "Churnhouse", "Menu", "Collection"];
const anchors = [0, 7, 22, 23];
const pad = (i) => String(i + 1).padStart(2, "0");
export function Pic({ id, ...props }) {
  return <img draggable="false" alt="" src={"/" + id + ".webp"} {...props} />;
}
function Dust({ i, mixed = false }) {
  return (
    <div className="dust">
      {Array.from({ length: 19 }, (_, n) => (
        <Pic
          key={n}
          id={"p" + (mixed ? n % 6 : i)}
          style={{
            left: ((n * 37) % 100) + "%",
            top: ((n * 53) % 93) + "%",
            width: 3 + ((n * 7) % 8) + "%",
            "--phase": -n * 0.76 + "s",
            "--lag": (n % 7) * 0.045 + "s",
            "--x": 50 - ((n * 37) % 100) + "vw",
            "--y": 50 - ((n * 53) % 93) + "vh",
            rotate: n * 83 + "deg",
          }}
        />
      ))}
    </div>
  );
}
function Forecast({ i, go, build, gallery = false }) {
  const [
    name,
    type,
    title,
    copy,
    ingredients,
    temp,
    texture,
    pair,
    a,
    b,
    color,
    left,
    right,
  ] = F[i];
  return (
    <section
      className={"forecast " + (gallery ? "gallery" : "")}
      style={{ background: "linear-gradient(" + a + "," + b + ")", color }}
    >
      <div
        className="giant"
        style={{ opacity: [0.71, 0.19, 0.55, 0.66, 0.13, 0.94][i] }}
      >
        <span>{left}</span>
        <span>{right}</span>
      </div>
      <Dust i={i} />
      <Pic className="hero" id={"hero" + i} alt={type} />
      {gallery ? (
        <>
          <small className="ticker">
            {(
              name +
              "　 ✦✦　 " +
              ingredients.replaceAll(",", "　 ✦✦　 ") +
              "　 ✦✦　 −" +
              temp +
              "°C　　 "
            ).repeat(5)}
          </small>
          <div className="front">
            <small>
              Front {pad(i)} / 06 · {name}
            </small>
            <h1>-{temp}°</h1>
            {type}
          </div>
          <button className="pill use" onClick={() => build(i)}>
            Build with this　→
          </button>
        </>
      ) : (
        <>
          <article>
            <small>
              Forecast {pad(i)} / 06 · {name}
            </small>
            <h1>{title}</h1>
            <p>
              <b>{type}.</b> {copy}
            </p>
            <div className="tags">
              {ingredients.split(",").map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <button className="pill" onClick={() => build(i)}>
              Build with this　→
            </button>
          </article>
          <aside>
            <div className="temp">
              <svg viewBox="0 0 100 100">
                <defs>
                  <path
                    id="ring"
                    d="M50 50m-44 0a44 44 0 1 1 88 0a44 44 0 1 1 -88 0"
                  />
                </defs>
                <text fill="currentColor" fontSize="8" letterSpacing="3">
                  <textPath href="#ring">
                    {name.toUpperCase()} WARNING　✦　Churn & Craft　✦
                  </textPath>
                </text>
              </svg>
              -{temp}°
            </div>
            {[
              ["High", "−" + temp + "°C"],
              ["Texture", texture],
              ["Scoops", "Two"],
              ["Pairs with", pair],
            ].map(([k, v]) => (
              <div className="stat" key={k}>
                <small>{k}</small>
                {v}
              </div>
            ))}
          </aside>
          <div className="controls">
            <small>{pad(i)} / 06</small>
            {F.map(([n], j) => (
              <button
                key={n}
                aria-label={n}
                aria-current={j === i}
                onClick={() => go(j)}
              />
            ))}
            <small>——　Scroll to change the weather</small>
            <button
              aria-label="Previous forecast"
              onClick={() => go((i + 5) % 6)}
            >
              ←
            </button>
            <button aria-label="Next forecast" onClick={() => go((i + 1) % 6)}>
              →
            </button>
          </div>
        </>
      )}
    </section>
  );
}
function Process({ i, go }) {
  const [name, title, desc, bg, color, art] = S[i];
  return (
    <section
      className={"process step" + i}
      style={{
        color,
        background:
          "radial-gradient(ellipse at 51% 10%,#ffffff44,transparent 80%)," + bg,
      }}
    >
      {i < 5 && <Dust i={[0, 5, 1, 2, 3][i]} />}
      {art && <Pic className="ingredient" id={art} />}
      {i === 3 && <div className="matcha" />}
      {i === 4 && (
        <div className="fruit">
          <Pic id="passion" />
          <Pic id="p3" />
        </div>
      )}
      {(i === 5 || i === 7) && (
        <div className="lineup">
          {F.map(([n], j) => (
            <button key={n} aria-label={n} onClick={() => go(j)}>
              <Pic
                id={(i === 5 ? "s" : "c") + j}
                style={{ animationDelay: 0.16 + j * 0.065 + "s" }}
              />
            </button>
          ))}
        </div>
      )}
      <article>
        <small>Step {pad(i)} / 08 · The Churnhouse</small>
        <h1>{title}</h1>
        <p>{desc}</p>
      </article>
      <nav>
        {S.map(([n], j) => (
          <button key={n} aria-current={i === j} onClick={() => go(7 + j)}>
            {n} {pad(j)}
          </button>
        ))}
      </nav>
    </section>
  );
}
export default function Home() {
  const [[pos, previous], set] = useState([0, null]),
    [motion, setMotion] = useState(null),
    [account, setAccount] = useState(null),
    [selection, selectFlavor] = useState({ id: null, key: 0 }),
    [menu, toggle] = useState(false);
  const go = (n) => {
    toggle(false);
    const target = { 22: ".liveMenu", 23: ".collection", 24: "#build" }[n];
    window.scrollTo(
      0,
      target ? document.querySelector(target).offsetTop : n * innerHeight,
    );
  };
  const build = (i) => {
    selectFlavor((prev) => ({ id: i, key: prev.key + 1 }));
    go(24);
  };
  useEffect(() => {
    if (previous === null) return;
    const id = setTimeout(() => set(([current]) => [current, null]), 820);
    return () => clearTimeout(id);
  }, [pos, previous]);
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then(setAccount)
      .catch(() => {});
  }, []);
  useLayoutEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const configure = () => setMotion(!preference.matches);
    configure();
    preference.addEventListener("change", configure);
    history.scrollRestoration = "manual";
    let last = innerHeight;
    const sync = () => {
      const p = scrollY / innerHeight;
      const next = Math.min(24, Math.round(p));
      set((state) => (state[0] === next ? state : [next, state[0]]));
      if (p > 14 && p < 22)
        document
          .querySelectorAll(".gallery")
          .forEach((el, i) =>
            el.style.setProperty(
              "--offset",
              Math.max(-1, Math.min(1, p - 16 - i)),
            ),
          );
      document.documentElement.style.setProperty(
        "--progress",
        Math.max(0, Math.min(1, p - 5.5)),
      );
      document.documentElement.style.setProperty(
        "--slide",
        Math.min(6, Math.max(0, p - 15)) * -76 + "vw",
      );
    };
    const resize = () => {
      const i = Math.round(scrollY / last);
      last = innerHeight;
      if (i < 22) go(i);
      else sync();
    };
    const keys = (e) => {
      if (e.target.tagName === "INPUT") return;
      let i = Math.round(scrollY / innerHeight);
      if (i < 6 && ["ArrowRight", "ArrowLeft"].includes(e.key))
        go((i + (e.key === "ArrowRight" ? 1 : 5)) % 6);
    };
    const mouse = (e) => {
      document.documentElement.style.setProperty(
        "--mx",
        e.clientX / innerWidth - 0.5,
      );
      document.documentElement.style.setProperty(
        "--my",
        e.clientY / innerHeight - 0.5,
      );
    };
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) =>
          e.target.classList.toggle("visible", e.isIntersecting),
        ),
      { threshold: 0.06 },
    );
    document
      .querySelectorAll(".liveMenu,.collection,footer")
      .forEach((el) => observer.observe(el));
    go(location.hash === "#build" ? 24 : 0);
    sync();
    let frame = 0,
      pointer;
    function schedule() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        sync();
        if (pointer) {
          mouse(pointer);
          pointer = null;
        }
      });
    }
    const events = {
      scroll: schedule,
      resize,
      keydown: keys,
      pointermove: (e) => {
        pointer = e;
        schedule();
      },
    };
    for (let k in events) addEventListener(k, events[k]);
    return () => {
      preference.removeEventListener("change", configure);
      cancelAnimationFrame(frame);
      observer.disconnect();
      for (let k in events) removeEventListener(k, events[k]);
    };
  }, []);
  const links = names.map((n, i) => (
    <button key={n} onClick={() => go(anchors[i])}>
      {n}
    </button>
  ));
  const color =
    pos < 6 ? F[pos][10] : pos >= 7 && pos < 15 ? S[pos - 7][4] : undefined;
  return (
    <>
      <header style={{ color }}>
        <button className="logo" onClick={() => go(0)}>
          <svg viewBox="0 0 52 20" fill="currentColor">
            <path d="M0 9H52V11H0ZM7 9a6 6 0 1 1 12 0L13 19ZM33 9a6 6 0 1 1 12 0L39 19Z" />
          </svg>
          Churn & Craft
        </button>
        <div className={menu ? "open" : ""}>
          {links}
          <a href="/order">Order</a>
          <button onClick={() => go(24)}>Build a cone</button>
        </div>
        <a className="pill reserveLink" href="/reserve">
          Reserve a table
        </a>
        <a className="pill accountLink" href="/account">
          {account ? "My account" : "Sign in / Sign up"}
        </a>
        <button
          className="motionSwitch"
          aria-pressed={!!motion}
          aria-label={motion ? "Pause animations" : "Play animations"}
          title={motion ? "Pause animations" : "Play animations"}
          onClick={() => setMotion(!motion)}
        >
          {motion ? "Ⅱ" : "▶"}
        </button>
        <button className="mobile" onClick={() => toggle(!menu)}>
          {menu ? "×" : "☰"}
        </button>
      </header>
      <main className={motion ? "motion" : "still"}>
        <div className="story">
          <div className="sticky">
            {[previous, pos].map(
              (pos) =>
                pos !== null &&
                pos < 15 && (
                  <div
                    inert={pos === previous}
                    className={
                      "scene " +
                      (pos === previous ? "outgoing" : pos < 6 ? "wave" : "")
                    }
                    key={pos}
                  >
                    {pos < 6 ? (
                      <Forecast i={pos} go={go} build={build} />
                    ) : pos === 6 ? (
                      <section className="intro">
                        <h1>
                          Every scoop
                          <br />
                          is a forecast.
                        </h1>
                        <small>The Churnhouse</small>
                        <h1>
                          Here’s how we
                          <br />
                          make the weather.
                        </h1>
                      </section>
                    ) : pos < 15 ? (
                      <Process i={pos - 7} go={go} />
                    ) : null}
                  </div>
                ),
            )}
            {pos >= 15 && pos <= 22 && (
              <div className="track">
                <section className="intro">
                  <small>The forecast gallery</small>
                  <h1>
                    Six fronts.
                    <br />
                    One freezer.
                  </h1>
                </section>
                {F.map(([n], i) => (
                  <Forecast i={i} key={n} gallery build={build} />
                ))}
              </div>
            )}
          </div>
        </div>
        <div id="build" role="region" aria-label="Build a cone">
          <Builder embedded initial={selection.id} key={selection.key} />
        </div>
        <section className="liveMenu">
          <Menu />
        </section>
        <section className="collection">
          <small>The collection</small>
          <h1>Six forecasts.</h1>
          <p>All six, every day, from 2:30 pm to midnight.</p>
          <div className="cones">
            {F.map(([n, t], j) => (
              <button
                style={{ "--lag": j * 0.085 + "s" }}
                key={n}
                onClick={() => go(j)}
              >
                <Pic id={"c" + j} alt={n} />
                <small>{n}</small>
                {t}
              </button>
            ))}
          </div>
          <Dust mixed />
          <svg viewBox="0 0 1000 200">
            <defs>
              <linearGradient id="metal" x2="0" y2="1">
                <stop stopColor="#45342d" />
                <stop offset=".12" stopColor="white" />
                <stop offset=".4" stopColor="#554239" />
                <stop offset=".8" stopColor="#fff" />
                <stop offset="1" stopColor="#695044" />
              </linearGradient>
            </defs>
            <path
              fill="url(#metal)"
              d="M-10 50C360 -55 707 349 1000 49C766 367 370 3 -10 84Z"
            />
          </svg>
        </section>
        <footer>
          <div className="melt" aria-hidden="true">
            {Array.from({ length: 32 }, (_, i) => (
              <i
                key={i}
                style={{
                  backgroundColor: [
                    "#85204b",
                    "#ce8b38",
                    "#fff1cb",
                    "#522d70",
                    "#f9de76",
                  ][(i * 7) % 5],
                  height: 5 + ((i * 17) % 18) + "vh",
                  "--lag": (i % 6) * 0.06 + "s",
                }}
              />
            ))}
          </div>
          <div className="fall">
            {F.map(([n], i) => (
              <Pic
                key={n}
                id={"s" + i}
                style={{
                  left: 3 + i * 16 + "%",
                  "--lag": ((i * 5) % 6) * 0.09 + "s",
                }}
              />
            ))}
          </div>
          <h1>
            <b>Churn &</b>
            <span>Craft</span>
          </h1>
          <Pic id="c0" />
          <div className="foot">
            <a className="pill" href="/reserve">
              Reserve a table →
            </a>
            <div>
              {links}
              <a href="/order">Order</a>
              <button onClick={() => go(24)}>Build a cone</button>
            </div>
            <div>
              {["IG", "TT", "YT", "PN"].map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </div>
          <address className="visit">
            <div>
              <strong>Address</strong>Gurugram, Haryana
            </div>
            <div>
              <strong>Opening hours</strong>2:30 pm – 12:00 am
            </div>
            <div>
              <strong>For deliveries please call</strong>
              <a href="tel:+91222222">+91 222222</a>
            </div>
          </address>
        </footer>
      </main>
    </>
  );
}
