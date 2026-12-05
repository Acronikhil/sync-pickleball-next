"use client";

import { useEffect } from "react";
import { dinky, type DinkyState } from "@/lib/dinky/controller";
import { booking } from "@/lib/dinky/booking";

/** No activity for this long and Dinky dozes off. */
const SLEEP_AFTER = 45_000;
/** A new visit counts as "coming back" if the last one was this long ago. */
const AWAY_FOR = 30 * 60_000;
/** Coming back to the tab after this long also gets a hello. */
const TAB_AWAY_FOR = 10 * 60_000;

const LAST_SEEN = "dinky-last-seen";
const WELCOMED_AT = "dinky-welcomed-at";

/**
 * Anything that leads to booking: our own booking screen, and the Book Now
 * links to District or Hudle. Mark any other button with data-dinky-book.
 */
const BOOK_TARGETS = '[data-dinky-book], a[href^="/club/book"], a[href*="district.in"], a[href*="hudle.in"]';

const STATES: DinkyState[] = ["IDLE", "EXCITED", "SAD", "CELEBRATE", "HOVER", "SLEEPY", "WELCOME_BACK"];

function read(storage: () => Storage, key: string) {
  try {
    return Number(storage().getItem(key) ?? 0);
  } catch {
    return 0;
  }
}
function write(storage: () => Storage, key: string, value: number) {
  try {
    storage().setItem(key, String(value));
  } catch {}
}
const local = () => window.localStorage;

/** Where Dinky should look (in SVG units) to face an element. */
function lookAt(target: Element) {
  const anchor = dinky.anchor();
  if (!anchor) return { x: 0, y: 0 };
  const a = anchor.getBoundingClientRect();
  const t = target.getBoundingClientRect();
  const dx = t.left + t.width / 2 - (a.left + a.width / 2);
  const dy = t.top + t.height / 2 - (a.top + a.height * 0.35);
  const dist = Math.hypot(dx, dy) || 1;
  return { x: +((dx / dist) * 3.4).toFixed(2), y: +((dy / dist) * 3.4).toFixed(2) };
}

/**
 * Turns what the visitor does into Dinky states. Mount once per page (the
 * home page and the club shell do): it watches for inactivity, a returning
 * visitor and Book Now, and replays a recent booking abandonment.
 *
 * Preview any state by adding ?dinky=SAD (or IDLE, EXCITED, CELEBRATE,
 * HOVER, SLEEPY, WELCOME_BACK) to the address.
 */
export function DinkyDirector() {
  useEffect(() => {
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));

    // ---- Preview, for checking animations.
    const preview = new URLSearchParams(window.location.search).get("dinky")?.toUpperCase() as DinkyState | undefined;
    if (preview && STATES.includes(preview)) later(() => dinky.request(preview), 900);

    // ---- A booking that was started and dropped, on another page.
    later(() => booking.consumeAbandoned(), 700);

    // ---- Coming back after a while: a wave, once per visit.
    const now = Date.now();
    const last = read(local, LAST_SEEN);
    const welcomedRecently = now - read(local, WELCOMED_AT) < AWAY_FOR;
    // Both writes wait in timers, so if React runs this effect twice (it does
    // in development) the second run still sees the visitor was away.
    if (last && now - last > AWAY_FOR && !welcomedRecently) {
      later(() => {
        write(local, WELCOMED_AT, Date.now());
        dinky.request("WELCOME_BACK");
      }, 1400);
    }
    later(() => write(local, LAST_SEEN, Date.now()), 1500);
    const seen = window.setInterval(() => write(local, LAST_SEEN, Date.now()), 60_000);

    let hiddenAt = 0;
    // Leaving the page (a Book Now link, another tab, the back button) never
    // fires "pointer left the button", so calm him down here instead.
    const onLeave = () => {
      hovered = null;
      dinky.calm();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) onLeave();
    };
    const onVisibility = () => {
      if (document.hidden) {
        onLeave();
        hiddenAt = Date.now();
        write(local, LAST_SEEN, hiddenAt);
        return;
      }
      if (hiddenAt && Date.now() - hiddenAt > TAB_AWAY_FOR && Date.now() - read(local, WELCOMED_AT) > AWAY_FOR) {
        write(local, WELCOMED_AT, Date.now());
        dinky.request("WELCOME_BACK");
      }
      hiddenAt = 0;
    };

    // ---- Inactivity: doze off, and wake up on the next sign of life.
    let sleepTimer = 0;
    const armSleep = () => {
      window.clearTimeout(sleepTimer);
      sleepTimer = window.setTimeout(() => {
        if (!document.hidden) dinky.request("SLEEPY");
      }, SLEEP_AFTER);
    };
    let lastActivity = 0;
    const onActivity = () => {
      // Pointer moves fire a lot; once a second is plenty.
      const t = Date.now();
      if (t - lastActivity < 1000 && dinky.get().state !== "SLEEPY") return;
      lastActivity = t;
      dinky.wake();
      armSleep();
    };
    armSleep();

    // ---- Book Now: look at it and get a little excited.
    let hovered: Element | null = null;
    const onOver = (event: Event) => {
      const target = (event.target as Element | null)?.closest?.(BOOK_TARGETS);
      if (!target || target === hovered) return;
      hovered = target;
      dinky.hoverStart(lookAt(target));
    };
    const onOut = (event: Event) => {
      if (!hovered) return;
      const next = (event as FocusEvent | PointerEvent).relatedTarget as Node | null;
      if (next && hovered.contains(next)) return;
      hovered = null;
      dinky.hoverEnd();
    };
    // Phones have no hover: a tap on Book Now gets the same reaction.
    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      const target = (event.target as Element | null)?.closest?.(BOOK_TARGETS);
      if (!target) return;
      dinky.hoverStart(lookAt(target));
      later(() => dinky.hoverEnd(), 700);
    };
    // Heading off to District or Hudle: Dinky's excited for you. (Whether that
    // booking finishes happens on their site, which we can't see.)
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href*="district.in"], a[href*="hudle.in"]');
      if (link) dinky.request("EXCITED");
    };

    const activity = ["pointermove", "pointerdown", "keydown", "scroll", "touchstart", "wheel"] as const;
    activity.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("pointerover", onOver);
    document.addEventListener("focusin", onOver);
    document.addEventListener("pointerout", onOut);
    document.addEventListener("focusout", onOut);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("click", onClick);
    window.addEventListener("blur", onLeave);
    window.addEventListener("pagehide", onLeave);
    window.addEventListener("pageshow", onPageShow);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.clearInterval(seen);
      window.clearTimeout(sleepTimer);
      activity.forEach((e) => window.removeEventListener(e, onActivity));
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("focusin", onOver);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("focusout", onOut);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("click", onClick);
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("pagehide", onLeave);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  return null;
}
