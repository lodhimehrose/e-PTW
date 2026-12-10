"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const DURATION = 2600;

/** Website, contractor portal and admin panel each count as one area. */
function areaOf(path: string) {
  if (path.startsWith("/admin")) return "admin";
  if (path.startsWith("/portal")) return "portal";
  return "site";
}

function skip(path: string) {
  return path.startsWith("/verify") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Opening animation: the SMA seal appears alone in the middle,
 * then the two navy panels slide apart like a gate.
 * It plays on every fresh page load (landing or refresh) and when moving
 * between the website, the portal and the admin panel — never twice in a row.
 */
export function GateIntro() {
  const path = usePathname() || "/";
  const lastArea = useRef<string | null>(null);
  const timer = useRef(0);

  useEffect(() => {
    const root = document.documentElement;
    const area = areaOf(path);

    function finish() {
      root.classList.remove("gate-on");
    }

    if (lastArea.current === null) {
      // First load: the inline script already started the gate before paint.
      lastArea.current = area;
      if (root.classList.contains("gate-on")) {
        timer.current = window.setTimeout(finish, DURATION);
      }
    } else if (lastArea.current !== area) {
      lastArea.current = area;
      if (!skip(path)) {
        window.clearTimeout(timer.current);
        root.classList.remove("gate-on");
        void root.offsetWidth; // restart the CSS animations
        root.classList.add("gate-on");
        timer.current = window.setTimeout(finish, DURATION);
      }
    }
  }, [path]);

  return (
    <div className="sma-gate" aria-hidden>
      <div className="sma-gate-panel sma-gate-left" />
      <div className="sma-gate-panel sma-gate-right" />
      <div className="sma-gate-seal">
        <span className="sma-gate-halo" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/sma-emblem.webp" alt="" width={240} height={240} />
      </div>
    </div>
  );
}
