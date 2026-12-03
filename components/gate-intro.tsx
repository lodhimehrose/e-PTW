"use client";

import { useEffect } from "react";

const DURATION = 2600;

/** Ask the gate intro to play again, e.g. right after a successful sign in. */
export function playGateIntro() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("sma-gate"));
}

/**
 * Opening animation: the SMA seal appears alone in the middle,
 * then the two navy panels slide apart like a gate.
 * It plays once per browser session and again after each sign in.
 */
export function GateIntro() {
  useEffect(() => {
    const root = document.documentElement;
    let timer = 0;

    function finish() {
      root.classList.remove("gate-on");
      try {
        sessionStorage.setItem("sma-gate-seen", "1");
      } catch {}
    }

    function play() {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      root.classList.remove("gate-on");
      void root.offsetWidth; // restart the CSS animations
      root.classList.add("gate-on");
      window.clearTimeout(timer);
      timer = window.setTimeout(finish, DURATION);
    }

    if (root.classList.contains("gate-on")) {
      timer = window.setTimeout(finish, DURATION);
    }
    window.addEventListener("sma-gate", play);
    return () => {
      window.removeEventListener("sma-gate", play);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="sma-gate" aria-hidden>
      <div className="sma-gate-panel sma-gate-left" />
      <div className="sma-gate-panel sma-gate-right" />
      <div className="sma-gate-seal">
        <span className="sma-gate-halo" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/sma-seal.webp" alt="" width={220} height={220} />
      </div>
    </div>
  );
}
