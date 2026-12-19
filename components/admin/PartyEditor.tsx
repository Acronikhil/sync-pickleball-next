"use client";

import { useEffect, useState } from "react";
import { createId, type PartyContent } from "@/lib/content";
import { getToken } from "@/lib/auth";
import { ClubError, club, clubAdminToken, send, type GuestBoard, type RazorpayStatus } from "@/lib/party";
import { CheckboxField, TextAreaField, TextField } from "./Fields";

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="a-subsection">
      <div className="a-subsection-head">
        <span className="a-label">{title}</span>
      </div>
      {children}
    </div>
  );
}

/**
 * The party page (/christmas): its switch, every word on it, and the home
 * page card. Saved with Publish like the rest of the site.
 */
export function PartyEditor({ party, onChange }: { party: PartyContent; onChange: (party: PartyContent) => void }) {
  const set = <K extends keyof PartyContent>(key: K) => (value: PartyContent[K]) => onChange({ ...party, [key]: value });

  return (
    <>
      <Block title="Show it">
        <CheckboxField label="Party page is open for sign-ups" checked={party.enabled} onChange={set("enabled")} />
        <CheckboxField label="Show a party card on the home page" checked={party.nudge} onChange={set("nudge")} />
        {party.nudge && <TextField label="Home page card text" value={party.nudgeText} onChange={set("nudgeText")} />}
        <CheckboxField label="Show a link in the top bar" checked={party.navLink} onChange={set("navLink")} />
        {party.navLink && <TextField label="Top bar link text" value={party.navLabel} onChange={set("navLabel")} />}
        <CheckboxField label="Show a banner above the top bar" checked={party.banner} onChange={set("banner")} />
        {party.banner && <TextField label="Banner text" value={party.bannerText} hint="Keep it short so it fits on a phone." onChange={set("bannerText")} />}
        <p className="a-hint">
          The page lives at <a href="/christmas/" target="_blank" rel="noreferrer">/christmas</a>. The link and banner say
          Upcoming event before the start time, Live now until the end time, and hide after that. Changes here go live
          when you publish.
        </p>
      </Block>

      <Block title="Payment">
        <TextField
          label="Razorpay Payment Page link"
          value={party.paymentLink}
          placeholder="https://rzp.io/rzp/..."
          hint="Quickest way to start. Make a Payment Page in the Razorpay app (Payment Pages, Create), ask for name, phone and how many people, and paste its link here. Guests pay on Razorpay and you see them in the Razorpay app. Leave empty to take sign-ups on this page through the club instead."
          onChange={set("paymentLink")}
        />
        {party.paymentLink.trim() && (
          <>
            <TextField label="Starts (India time)" type="datetime-local" value={party.startsAt} onChange={set("startsAt")} />
            <TextField
              label="Ends (India time)"
              type="datetime-local"
              value={party.endsAt}
              min={party.startsAt || undefined}
              hint='The page shows the date and time from these, and counts down to the start. Leave the end empty to show the start as "6 pm onwards".'
              onChange={set("endsAt")}
            />
            <TextField label="Price per person (₹)" type="number" value={party.priceText} placeholder="499" onChange={set("priceText")} />
          </>
        )}
      </Block>

      <Block title="Top of the page">
        <TextField label="Small line above the title" value={party.kicker} onChange={set("kicker")} />
        <TextField label="Title" value={party.title} onChange={set("title")} />
        <TextField label="Coloured word" value={party.titleAccent} onChange={set("titleAccent")} />
        <TextField label="Handwritten line" value={party.titleScript} onChange={set("titleScript")} />
        <TextAreaField label="Intro" value={party.intro} onChange={set("intro")} rows={3} />
      </Block>

      <Block title="What's on">
        <TextField label="Heading" value={party.highlightsTitle} onChange={set("highlightsTitle")} />
        {party.highlights.map((h, index) => (
          <div key={h.id} className="a-nested">
            <div className="a-nested-head">
              <strong>Line {index + 1}</strong>
              <div className="a-row-actions">
                <button
                  type="button"
                  className="a-icon-btn"
                  title="Remove"
                  onClick={() => onChange({ ...party, highlights: party.highlights.filter((x) => x.id !== h.id) })}
                >
                  ×
                </button>
              </div>
            </div>
            <TextField
              label="Text"
              value={h.text}
              placeholder="🎄 Christmas mixer games"
              onChange={(text) =>
                onChange({ ...party, highlights: party.highlights.map((x) => (x.id === h.id ? { ...x, text } : x)) })
              }
            />
          </div>
        ))}
        <button
          type="button"
          className="a-btn a-btn-sm"
          onClick={() => onChange({ ...party, highlights: [...party.highlights, { id: createId("hl"), text: "" }] })}
        >
          + Add a line
        </button>
      </Block>

      <Block title="Sign-up box">
        <TextField label="Button" value={party.buttonLabel} onChange={set("buttonLabel")} />
        <TextField label="After signing up: heading" value={party.successTitle} onChange={set("successTitle")} />
        <TextAreaField label="After signing up: message" value={party.successBody} onChange={set("successBody")} rows={2} />
        <TextField label="Small print under the button" value={party.smallPrint} onChange={set("smallPrint")} />
        <TextField
          label="Club event id (optional)"
          value={party.eventId}
          hint="Leave empty to use the first open event with Christmas in its title."
          onChange={set("eventId")}
        />
      </Block>
    </>
  );
}

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/**
 * Razorpay keys and the guest list. These live in the club's server, never in
 * the site's files: the secret is stored encrypted and can't be read back.
 */
export function PartyPayments({ eventId }: { eventId: string }) {
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<RazorpayStatus | null>(null);
  const [board, setBoard] = useState<GuestBoard | null>(null);
  const [keyId, setKeyId] = useState("");
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const fail = (e: unknown) => setNote({ ok: false, text: e instanceof ClubError ? e.message : "That didn't work. Please try again." });
  const query = eventId ? `?event=${encodeURIComponent(eventId)}` : "";

  async function connect() {
    const google = getToken();
    if (!google) return setNote({ ok: false, text: "Your sign-in has run out. Sign out and in again, then retry." });
    setBusy("connect");
    setNote(null);
    try {
      const t = await clubAdminToken(google);
      setToken(t);
      const s = await club<RazorpayStatus>("/admin/payments/razorpay", {}, t);
      setStatus(s);
      setKeyId(s.keyId ?? "");
      await loadGuests(t);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  async function loadGuests(t = token) {
    if (!t) return;
    try {
      setBoard(await club<GuestBoard>(`/admin/party/signups${query}`, {}, t));
    } catch (e) {
      if (!(e instanceof ClubError && e.code === "no_party")) fail(e);
      setBoard(null);
    }
  }

  useEffect(() => {
    void loadGuests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  async function save() {
    setBusy("save");
    setNote(null);
    try {
      const s = await send<RazorpayStatus>("/admin/payments/razorpay", "PUT", { keyId, keySecret: secret }, token ?? undefined);
      setStatus(s);
      setSecret("");
      const test = await send<{ ok: boolean; message: string }>("/admin/payments/razorpay/test", "POST", undefined, token ?? undefined);
      setNote({ ok: test.ok, text: `Saved. ${test.message}` });
      setStatus(await club<RazorpayStatus>("/admin/payments/razorpay", {}, token ?? undefined));
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  async function test() {
    setBusy("test");
    setNote(null);
    try {
      const r = await send<{ ok: boolean; message: string }>("/admin/payments/razorpay/test", "POST", undefined, token ?? undefined);
      setNote({ ok: r.ok, text: r.message });
      setStatus(await club<RazorpayStatus>("/admin/payments/razorpay", {}, token ?? undefined));
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  function downloadCsv() {
    if (!board) return;
    const cell = (v: string | number | null) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      ["Name", "Phone", "Email", "People", "Amount", "Status", "Signed up"].map(cell).join(","),
      ...board.signups.map((r) => [r.name, r.phone, r.email, r.guests, r.amount, r.status, dateTime(r.createdAt)].map(cell).join(",")),
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "party-guests.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!token) {
    return (
      <>
        <p className="a-hint">
          Razorpay keys and the guest list are kept on the club&apos;s server, not in the website files. Connect with
          your Google sign-in to see them.
        </p>
        <button type="button" className="a-btn a-btn-primary" onClick={connect} disabled={busy !== null}>
          {busy === "connect" ? "Connecting…" : "Connect to the club"}
        </button>
        {note && <p className={note.ok ? "a-hint" : "a-error"}>{note.text}</p>}
      </>
    );
  }

  return (
    <>
      <Block title="Razorpay">
        {status && !status.canSave && (
          <p className="a-error">The server can&apos;t store payment keys yet. Ask your developer to set SETTINGS_KEY first.</p>
        )}
        {status?.secretSaved && (
          <p className="a-hint">
            {status.mode === "LIVE" ? "Live keys saved: real money moves." : "Test keys saved: no real money moves."}
            {status.testedAt && ` Last test ${dateTime(status.testedAt)}: ${status.testOk ? "connected" : "failed"}.`}
          </p>
        )}
        <TextField label="Key id" value={keyId} placeholder="rzp_live_..." onChange={setKeyId} />
        <div className="a-field">
          <label className="a-label" htmlFor="rzp-secret">
            Key secret
          </label>
          <input
            id="rzp-secret"
            className="a-input"
            type="password"
            autoComplete="off"
            value={secret}
            placeholder={status?.secretSaved ? "Saved. Leave empty to keep it" : "Paste the key secret"}
            onChange={(e) => setSecret(e.target.value)}
          />
          <p className="a-hint">Stored encrypted. Nobody can read it back here, so keep your own copy in Razorpay.</p>
        </div>
        <div className="a-row-actions">
          <button type="button" className="a-btn a-btn-primary" onClick={save} disabled={busy !== null || !keyId}>
            {busy === "save" ? "Saving…" : "Save and test"}
          </button>
          {status?.secretSaved && (
            <button type="button" className="a-btn" onClick={test} disabled={busy !== null}>
              {busy === "test" ? "Testing…" : "Test connection"}
            </button>
          )}
        </div>
        {note && <p className={note.ok ? "a-hint" : "a-error"}>{note.text}</p>}
        <p className="a-hint">
          Keys are under Razorpay Dashboard, Account &amp; Settings, API Keys. Start with test keys (rzp_test_) and a
          test card, then switch to live keys.
        </p>
      </Block>

      <Block title="Guest list">
        {!board ? (
          <p className="a-hint">No open party event yet. Create one at Front desk, Events with Christmas in its title.</p>
        ) : (
          <>
            <p className="a-hint">
              {board.party.title}: {board.paidGuests} {board.paidGuests === 1 ? "person" : "people"} confirmed, ₹
              {board.paidAmount.toLocaleString("en-IN")} paid online, {board.party.spotsLeft} spots left.
            </p>
            {board.signups.map((r) => (
              <div key={r.id} className="a-nested">
                <div className="a-nested-head">
                  <strong>
                    {r.name} · {r.guests} {r.guests === 1 ? "person" : "people"}
                  </strong>
                  <span className="a-tag">{r.status === "PENDING" ? "Not paid" : r.status === "FREE" ? "Free" : `Paid ₹${r.amount}`}</span>
                </div>
                <p className="a-hint">
                  {r.phone}
                  {r.email ? ` · ${r.email}` : ""} · {dateTime(r.createdAt)}
                </p>
              </div>
            ))}
            <div className="a-row-actions">
              <button type="button" className="a-btn a-btn-sm" onClick={() => loadGuests()}>
                Refresh
              </button>
              {board.signups.length > 0 && (
                <button type="button" className="a-btn a-btn-sm" onClick={downloadCsv}>
                  Download as a spreadsheet
                </button>
              )}
            </div>
          </>
        )}
      </Block>
    </>
  );
}
