"use client";
import { useRef, useEffect, useState } from "react";
import { money } from "../menu";
const groups = [
  ["delivery", "Delivery"],
  ["dine", "Dine-in"],
  ["takeaway", "Takeaway"],
];
export default function OrderAlerts({ bookings, busy, run }) {
  const audio = useRef(null),
    seen = useRef(new Set());
  const [sound, setSound] = useState("auto");
  const unread = bookings
    .filter((b) => b.order && b.status === "Pending")
    .sort((a, b) => Date.parse(a.placed) - Date.parse(b.placed));
  function play() {
    const player = audio.current;
    player.currentTime = 0;
    player
      .play()
      .then(() => setSound("on"))
      .catch(() => setSound("blocked"));
  }
  useEffect(() => {
    const ids = new Set(
      bookings
        .filter((b) => b.order && b.status === "Pending")
        .map((b) => b.order),
    );
    if (sound !== "off" && [...ids].some((id) => !seen.current.has(id))) play();
    seen.current = ids;
  }, [bookings, sound]);
  useEffect(() => {
    if (!unread.length) return;
    const title = document.title;
    document.title = "(" + unread.length + ") Unread orders · Churn & Craft";
    return () => {
      document.title = title;
    };
  }, [unread.length]);
  return (
    <>
      <audio preload="auto" ref={audio} src="/order-chime.wav" />
      <div className="alertTools">
        <b aria-live="polite">
          {unread.length} unread {unread.length === 1 ? "order" : "orders"}
        </b>
        <button
          type="button"
          onClick={() => {
            if (sound === "on") {
              audio.current.pause();
              setSound("off");
            } else play();
          }}
        >
          {sound === "on" ? "Mute sound" : "Enable sound"}
        </button>
        {sound === "blocked" && (
          <small>Tap Enable sound to allow order chimes.</small>
        )}
      </div>
      {unread.length > 0 && (
        <div className="orderPopup" role="region" aria-label="Unread orders">
          <div className="alertHead">Unread orders · {unread.length}</div>
          {groups.map(([key, label]) => {
            const list = unread.filter(
              (b) => (b.table ? "dine" : b.channel) === key,
            );
            if (!list.length) return null;
            return (
              <div key={key} className={"alertGroup " + key}>
                <h3>
                  {label} · {list.length}
                </h3>
                {list.map((b) => (
                  <div className="alertOrder" key={b.order}>
                    <b>
                      {b.table ? "Table " + b.table : b.name} · #
                      {b.order.slice(0, 8)}
                    </b>
                    <p>
                      {b.items
                        .map((i) => i.quantity + " × " + i.name)
                        .join(", ")}
                    </p>
                    {b.address && <p>{b.address}</p>}
                    <div>
                      <b>
                        {money(
                          b.items.reduce((n, i) => n + i.quantity * i.cents, 0),
                        )}
                      </b>
                      <button
                        disabled={busy}
                        onClick={() =>
                          run(
                            {
                              op: "status",
                              previous: "Pending",
                              status: "Accepted",
                              id: b.order,
                            },
                            "Order accepted",
                          )
                        }
                      >
                        Accept order
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
