"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// The Sync Club API (api.syncpickleball.com in production). Read here directly so this
// file also works on its own, without the rest of the club code.
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8090/api";

/** Pages that aren't counted: the site editor, and the club's staff and admin screens. */
const SKIP = ["/admin", "/club/admin", "/club/desk"];

type Nav = Navigator & { globalPrivacyControl?: boolean };

/**
 * Counts page views for the admin's traffic report. No cookies and nothing
 * saved on the visitor's device: it sends the page, the site they came from
 * and any campaign tags (first page only), and whether it's a phone, tablet
 * or computer. People whose browser asks not to be tracked aren't counted.
 * See TrafficService in the Sync Club API for how visits are worked out.
 */
export function TrafficBeacon() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (!pathname || SKIP.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return;
    const nav = navigator as Nav;
    if (nav.doNotTrack === "1" || nav.globalPrivacyControl || nav.webdriver) return;
    // A build without an API address points at a developer's machine: don't send from a real site.
    const local = (h: string) => /^(localhost|127\.0\.0\.1)$/.test(h);
    if (local(new URL(API_BASE).hostname) && !local(location.hostname)) return;

    const isFirst = first.current;
    first.current = false;
    const q = new URLSearchParams(location.search);
    const w = window.innerWidth;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const body = JSON.stringify({
      path: pathname,
      referrer: isFirst ? document.referrer : "",
      utmSource: isFirst ? q.get("utm_source") : null,
      utmMedium: isFirst ? q.get("utm_medium") : null,
      utmCampaign: isFirst ? q.get("utm_campaign") : null,
      device: w < 640 ? "PHONE" : touch && w < 1200 ? "TABLET" : "COMPUTER",
    });
    const url = `${API_BASE}/track`;
    // Plain text keeps it a "simple" request: no extra round trip, and it survives leaving the page.
    const sent = navigator.sendBeacon?.(url, new Blob([body], { type: "text/plain" }));
    if (!sent) {
      fetch(url, { method: "POST", body, keepalive: true, mode: "no-cors", headers: { "Content-Type": "text/plain" } }).catch(() => {});
    }
  }, [pathname]);

  return null;
}
