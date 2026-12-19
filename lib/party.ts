/**
 * The party page talking to the Sync Club API: the party's date, price and
 * spots, guest sign-ups and Razorpay checkout. The editor also uses it for the
 * Razorpay keys and the guest list, signed in to the club with the same
 * Google account.
 */

import { siteConfig } from "@/site.config";
import type { PartyContent } from "@/lib/content";

const ZONE = "Asia/Kolkata";

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const india = (local: string) => (local ? `${local.slice(0, 16)}:00+05:30` : "");

/** An end at or before the start counts as no end: "6 pm onwards". */
export function when(start: string, end: string) {
  if (!start) return "";
  if (!end || Date.parse(end) <= Date.parse(start)) return `${day(start)} · ${time(start)} onwards`;
  return day(start) === day(end)
    ? `${day(start)} · ${time(start)} to ${time(end)}`
    : `${day(start)}, ${time(start)} to ${day(end)}, ${time(end)}`;
}
export const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: ZONE });
export const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: ZONE }).replace(":00", "").toLowerCase();

export const priceOf = (party: PartyContent) => Number(party.priceText.replace(/[^\d.]/g, ""));

export interface Party {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  fee: number;
  spotsLeft: number;
  payOnline: boolean;
}

export interface Checkout {
  keyId: string;
  orderId: string;
  amountPaise: number;
  name: string;
  description: string;
  prefill: Record<string, string>;
}

export interface Signup {
  id: string;
  status: "PENDING" | "PAID" | "FREE";
  amount: number;
  guests: number;
  checkout: Checkout | null;
}

export interface RazorpayStatus {
  canSave: boolean;
  keyId: string | null;
  secretSaved: boolean;
  mode: "TEST" | "LIVE" | null;
  updatedAt: string | null;
  testedAt: string | null;
  testOk: boolean | null;
}

export interface GuestRow {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  guests: number;
  amount: number;
  status: "PENDING" | "PAID" | "FREE";
  createdAt: string;
  paidAt: string | null;
}

export interface GuestBoard {
  party: Party;
  signups: GuestRow[];
  paidGuests: number;
  paidAmount: number;
}

export class ClubError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export async function club<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(init.headers);
  if (typeof init.body === "string") headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let res: Response;
  try {
    res = await fetch(`${siteConfig.apiUrl}${path}`, { ...init, headers, credentials: "omit" });
  } catch {
    throw new ClubError(0, "offline", "We couldn't reach the club just now. Check your connection and try again.");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ClubError(res.status, body.error ?? "error", body.message ?? "Something went wrong. Please try again.");
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const send = <T>(path: string, method: string, body?: unknown, token?: string) =>
  club<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) }, token);

/** Swaps the editor's Google sign-in for a club admin token. */
export async function clubAdminToken(googleIdToken: string): Promise<string> {
  const res = await send<{ accessToken: string; user: { role: string } }>("/auth/google", "POST", { idToken: googleIdToken });
  if (res.user.role !== "ADMIN") {
    throw new ClubError(403, "not_admin", "This Google account isn't a club admin. Ask the owner to add it to ADMIN_EMAILS.");
  }
  return res.accessToken;
}

const CHECKOUT_JS = "https://checkout.razorpay.com/v1/checkout.js";

interface RazorpayResult {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

/**
 * Opens Razorpay's own payment window. Resolves with what Razorpay hands back
 * once the guest has paid, or null if they close it.
 */
export async function payWithRazorpay(c: Checkout): Promise<RazorpayResult | null> {
  await new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[src="${CHECKOUT_JS}"]`) && "Razorpay" in window) return resolve();
    const s = document.createElement("script");
    s.src = CHECKOUT_JS;
    s.onload = () => resolve();
    s.onerror = () => reject(new ClubError(0, "blocked", "The payment window couldn't load. Turn off blockers for this site and try again."));
    document.head.append(s);
  });
  return new Promise((resolve) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rzp = new (window as any).Razorpay({
      key: c.keyId,
      order_id: c.orderId,
      amount: c.amountPaise,
      currency: "INR",
      name: c.name,
      description: c.description,
      prefill: c.prefill,
      theme: { color: "#6a4fc0" },
      handler: (r: RazorpayResult) => resolve(r),
      modal: { ondismiss: () => resolve(null) },
    });
    rzp.open();
  });
}
